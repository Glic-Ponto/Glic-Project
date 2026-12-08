import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import "./Carro3D.css";

/*
 * Carro 3D realista (Car Concept — Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0).
 * Ao carregar, as peças se encaixam. A rolagem (`progresso` 0 → 1) desmonta o carro
 * em vista explodida enquanto a câmera gira, e volta a montá-lo no fim.
 */

const URL_MODELO = "/models/carro.glb";
const limitar = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const suavizar = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const faixa = (v, a, b) => limitar((v - a) / (b - a));

// Como cada conjunto se afasta do carro. Distâncias em fração do comprimento do carro.
// ordem: 0 = primeira peça a sair (e última a voltar).
const CONJUNTOS = {
  roda: { ordem: 0, lateral: 0.34, frente: 0.06, cima: 0.02, giro: "roda" },
  porta: { ordem: 0.18, lateral: 0.42, cima: 0.06, abrir: 0.55 },
  capo: { ordem: 0.3, frente: 0.26, cima: 0.26, inclinar: -0.35 },
  traseira: { ordem: 0.34, frente: -0.28, cima: 0.22, inclinar: 0.3 },
  parabrisa: { ordem: 0.48, frente: 0.12, cima: 0.3 },
  teto: { ordem: 0.58, cima: 0.42 },
  laterais: { ordem: 0.66, cima: 0.16 },
  interior: { ordem: 0.78, cima: 0.24 },
  motor: { ordem: 0.9, cima: 0.34, frente: -0.04 }
};

function conjuntoDe(nome) {
  if (/^Wheel/i.test(nome)) return "roda";
  if (/^BodyDoor/i.test(nome)) return "porta";
  if (/^BodyHood/i.test(nome)) return "capo";
  if (/^(BodyRearPanels|License)/i.test(nome)) return "traseira";
  if (/^BodyWindshield/i.test(nome)) return "parabrisa";
  if (/^(BodyRoof|BodyPillars)/i.test(nome)) return "teto";
  if (/^BodyPanelsColor2/i.test(nome)) return "laterais";
  if (/^Interior/i.test(nome)) return "interior";
  if (/^Engine/i.test(nome)) return "motor";
  return null; // assoalho, eixos: ficam como base
}

function criarSombra() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradiente = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradiente.addColorStop(0, "rgba(0,0,0,0.85)");
  gradiente.addColorStop(0.55, "rgba(0,0,0,0.35)");
  gradiente.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, 256, 256);
  const textura = new THREE.CanvasTexture(canvas);
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false }));
}

/**
 * @param progresso  0 a 1, avanço da rolagem.
 * @param topoLivre  fração da altura ocupada pelo texto no topo (layout em pé); o carro fica abaixo.
 */
export default function Carro3D({ progresso = 0, topoLivre = 0.4 }) {
  const hostRef = useRef(null);
  const progressoRef = useRef(progresso);
  const topoLivreRef = useRef(topoLivre);
  const [carregado, setCarregado] = useState(0);
  const [estado, setEstado] = useState("carregando");

  useEffect(() => { progressoRef.current = progresso; }, [progresso]);
  useEffect(() => { topoLivreRef.current = topoLivre; }, [topoLivre]);

  useEffect(() => {
    const host = hostRef.current;
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setEstado("erro");
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    host.appendChild(renderer.domElement);

    const cena = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    cena.environmentIntensity = 0.9;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
    const luzChave = new THREE.DirectionalLight(0xffffff, 1.6);
    luzChave.position.set(5, 8, 4);
    cena.add(luzChave);
    const luzVermelha = new THREE.PointLight(0xd71920, 0, 0, 2);
    cena.add(luzVermelha);

    const raiz = new THREE.Group();
    cena.add(raiz);
    const sombra = criarSombra();
    sombra.rotation.x = -Math.PI / 2;
    cena.add(sombra);

    let partes = [];
    let comprimento = 4;
    let altura = 1.3;
    let carregouEm = 0;
    let quadro = 0;
    let explosaoAtual = 1;
    let descartado = false;

    let largura = 1;
    let alturaTela = 1;
    function redimensionar() {
      largura = host.clientWidth;
      alturaTela = host.clientHeight;
      if (!largura || !alturaTela) return;
      renderer.setSize(largura, alturaTela, false);
      camera.aspect = largura / alturaTela;
      camera.updateProjectionMatrix();
    }

    /*
     * Onde o carro deve ficar na tela em cada fase (mesma regra de layout do CSS):
     *  - tela larga (proporção ≥ 5:4 e ≥ 640px): texto à esquerda, carro à direita;
     *  - tela estreita/em pé: texto em cima, carro na área livre abaixo dele.
     * dx/dy deslocam o centro do carro (px); fh/fv são a fração da tela que ele pode ocupar.
     */
    function enquadramento(p) {
      const largo = largura / alturaTela >= 1.25 && largura >= 640;
      const topoLivre = limitar(topoLivreRef.current || 0.4, 0.15, 0.7) * alturaTela;
      const rodape = Math.min(72, alturaTela * 0.12);
      const lateral = { dx: largura * 0.18, dy: alturaTela * 0.04, fh: 0.44, fv: 0.56 };
      const abaixoDoTexto = { dx: 0, dy: (topoLivre - rodape) / 2, fh: 0.76, fv: limitar((alturaTela - topoLivre - rodape) / alturaTela * 0.8, 0.22, 0.66) };
      const inicio = largo ? lateral : abaixoDoTexto;
      const explodido = { dx: 0, dy: alturaTela * 0.03, fh: 0.78, fv: 0.58 };
      const fim = largo ? lateral : { dx: 0, dy: -alturaTela * 0.1, fh: 0.74, fv: 0.42 };
      const a = suavizar(faixa(p, 0.02, 0.3));
      const b = suavizar(faixa(p, 0.6, 0.9));
      const misturar = (chave) => inicio[chave] + (explodido[chave] - inicio[chave]) * a + (fim[chave] - explodido[chave]) * b;
      return { dx: misturar("dx"), dy: misturar("dy"), fh: misturar("fh"), fv: misturar("fv") };
    }
    const observador = new ResizeObserver(redimensionar);
    observador.observe(host);
    redimensionar();

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(URL_MODELO, (gltf) => {
      if (descartado) return;
      const modelo = gltf.scene;

      // Pintura nas cores da marca: vermelho DSom + grafite.
      modelo.traverse((obj) => {
        // A licença do modelo não cobre os logotipos Khronos (placa e emblema do volante).
        if (/^License|SteeringEmblem/i.test(obj.name)) obj.visible = false;
        if (!obj.isMesh) return;
        const materiais = Array.isArray(obj.material) ? obj.material : [obj.material];
        materiais.forEach((material) => {
          if (/paint ?1/i.test(material.name)) { material.color.set("#b5121a"); material.clearcoat = 1; material.clearcoatRoughness = 0.06; material.iridescence = 0; material.metalness = 0.55; material.roughness = 0.32; }
          if (/paint ?2/i.test(material.name)) { material.color.set("#141414"); material.iridescence = 0; }
        });
      });

      // Centraliza e apoia no chão (y = 0).
      const caixa = new THREE.Box3().setFromObject(modelo);
      const tamanho = caixa.getSize(new THREE.Vector3());
      const centro = caixa.getCenter(new THREE.Vector3());
      modelo.position.x -= centro.x;
      modelo.position.z -= centro.z;
      modelo.position.y -= caixa.min.y;
      raiz.add(modelo);
      raiz.updateMatrixWorld(true);

      const eixoComprimento = tamanho.x > tamanho.z ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      const eixoLateral = tamanho.x > tamanho.z ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      comprimento = Math.max(tamanho.x, tamanho.z);
      altura = tamanho.y;
      sombra.scale.set(eixoComprimento.x ? comprimento * 1.35 : tamanho.x * 1.9, eixoComprimento.z ? comprimento * 1.35 : tamanho.z * 1.9, 1);
      sombra.position.y = 0.005;

      // A frente do carro é o lado onde fica o capô.
      const base = modelo.getObjectByName("BodyUnderside") || modelo.children[0];
      const capo = modelo.getObjectByName("BodyHood");
      if (capo) {
        const centroCapo = new THREE.Box3().setFromObject(capo).getCenter(new THREE.Vector3());
        if (centroCapo.dot(eixoComprimento) < 0) eixoComprimento.negate();
      }

      const paiInverso = new THREE.Quaternion();
      partes = base.children.map((obj) => {
        const chave = conjuntoDe(obj.name);
        if (!chave) return null;
        const regra = CONJUNTOS[chave];
        const centroMundo = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
        const ladoLateral = Math.sign(centroMundo.dot(eixoLateral)) || 1;
        const ladoFrente = Math.sign(centroMundo.dot(eixoComprimento)) || 1;
        const deslocamentoMundo = new THREE.Vector3()
          .addScaledVector(eixoLateral, (regra.lateral || 0) * comprimento * ladoLateral)
          .addScaledVector(eixoComprimento, (regra.frente || 0) * comprimento * (chave === "roda" ? ladoFrente : 1))
          .addScaledVector(new THREE.Vector3(0, 1, 0), (regra.cima || 0) * comprimento);

        // Converte para o espaço do objeto pai (o assoalho pode ter rotação/escala própria).
        const pivoLocal = obj.parent.worldToLocal(centroMundo.clone());
        const destinoLocal = obj.parent.worldToLocal(centroMundo.clone().add(deslocamentoMundo));
        obj.parent.getWorldQuaternion(paiInverso).invert();
        const eixoLateralLocal = eixoLateral.clone().applyQuaternion(paiInverso).normalize();
        const eixoVerticalLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(paiInverso).normalize();

        let eixoGiro = null;
        let anguloMax = 0;
        if (regra.abrir) { eixoGiro = eixoVerticalLocal; anguloMax = regra.abrir * ladoLateral * (ladoFrente > 0 ? 1 : -1); }
        if (regra.inclinar) { eixoGiro = eixoLateralLocal; anguloMax = regra.inclinar; }
        if (regra.giro) eixoGiro = eixoLateralLocal;

        return {
          obj, chave,
          ordem: regra.ordem + (chave === "roda" ? (ladoFrente > 0 ? 0 : 0.06) : 0),
          posicaoInicial: obj.position.clone(),
          rotacaoInicial: obj.quaternion.clone(),
          pivo: pivoLocal,
          deslocamento: destinoLocal.sub(pivoLocal),
          eixoGiro, anguloMax
        };
      }).filter(Boolean);

      carregouEm = performance.now();
      setEstado("pronto");
    }, (evento) => {
      if (evento.lengthComputable) setCarregado(evento.loaded / evento.total);
    }, () => setEstado("erro"));

    const temporaria = new THREE.Quaternion();
    const relativa = new THREE.Vector3();

    function aplicar(parte, quanto, giroRoda) {
      const { obj, posicaoInicial, rotacaoInicial, pivo, deslocamento, eixoGiro, anguloMax, chave } = parte;
      const angulo = chave === "roda" ? giroRoda : anguloMax * quanto;
      if (eixoGiro && angulo) {
        temporaria.setFromAxisAngle(eixoGiro, angulo);
        relativa.copy(posicaoInicial).sub(pivo).applyQuaternion(temporaria);
        obj.position.copy(pivo).add(relativa);
        obj.quaternion.copy(rotacaoInicial).premultiply(temporaria);
      } else {
        obj.position.copy(posicaoInicial);
        obj.quaternion.copy(rotacaoInicial);
      }
      obj.position.addScaledVector(deslocamento, quanto);
    }

    const VERTICAL = new THREE.Vector3(0, 1, 0);
    const caixaCena = new THREE.Box3();
    const centroCaixa = new THREE.Vector3();
    const direcao = new THREE.Vector3();
    const direita = new THREE.Vector3();
    const cimaCamera = new THREE.Vector3();
    const canto = new THREE.Vector3();
    let distanciaAtual = 0;

    let anterior = performance.now();
    function desenhar(agora) {
      quadro = requestAnimationFrame(desenhar);
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      const p = progressoRef.current;

      const intro = carregouEm && !reduzirMovimento ? 1 - suavizar(limitar((agora - carregouEm) / 2200)) : 0;
      const rolagem = suavizar(faixa(p, 0.02, 0.4)) * (1 - suavizar(faixa(p, 0.62, 0.96)));
      const alvo = Math.max(intro, rolagem);
      explosaoAtual += (alvo - explosaoAtual) * Math.min(1, dt * 7);

      const giroRoda = -p * Math.PI * 6;
      partes.forEach((parte) => aplicar(parte, suavizar(limitar(explosaoAtual * 1.7 - parte.ordem * 0.7)), giroRoda));

      // Câmera: 3/4 frontal → lateral (vista explodida) → 3/4 frontal do outro lado.
      const balanco = reduzirMovimento ? 0 : Math.sin(agora / 4000) * 0.06;
      const angulo = 0.75 + Math.sin(p * Math.PI) * 1.6 - p * 1.5 + balanco;
      const quadroTela = enquadramento(p);
      camera.setViewOffset(largura, alturaTela, -quadroTela.dx, -quadroTela.dy, largura, alturaTela);

      // Distância calculada para o carro (montado ou explodido) caber no espaço reservado em qualquer tela.
      caixaCena.setFromObject(raiz);
      if (!caixaCena.isEmpty()) {
        caixaCena.getCenter(centroCaixa);
        const elevacao = 0.3 + explosaoAtual * 0.22;
        direcao.set(Math.cos(elevacao) * Math.sin(angulo), Math.sin(elevacao), Math.cos(elevacao) * Math.cos(angulo));
        direita.crossVectors(direcao, VERTICAL).normalize();
        cimaCamera.crossVectors(direita, direcao).normalize();
        const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const tanH = tanV * camera.aspect;
        let necessaria = 0;
        for (let i = 0; i < 8; i += 1) {
          canto.set(i & 1 ? caixaCena.max.x : caixaCena.min.x, i & 2 ? caixaCena.max.y : caixaCena.min.y, i & 4 ? caixaCena.max.z : caixaCena.min.z).sub(centroCaixa);
          const profundidade = canto.dot(direcao);
          necessaria = Math.max(necessaria,
            profundidade + Math.abs(canto.dot(direita)) / (tanH * quadroTela.fh),
            profundidade + Math.abs(canto.dot(cimaCamera)) / (tanV * quadroTela.fv));
        }
        distanciaAtual = distanciaAtual ? distanciaAtual + (necessaria - distanciaAtual) * Math.min(1, dt * 6) : necessaria;
        camera.position.copy(centroCaixa).addScaledVector(direcao, distanciaAtual);
        camera.lookAt(centroCaixa);
      }
      camera.updateProjectionMatrix();

      luzVermelha.position.set(-Math.sin(angulo) * comprimento, altura * 0.6, -Math.cos(angulo) * comprimento);
      luzVermelha.intensity = 18 * comprimento * (0.6 + explosaoAtual * 0.6);
      sombra.material.opacity = 0.9 - explosaoAtual * 0.4;

      renderer.render(cena, camera);
    }
    quadro = requestAnimationFrame(desenhar);

    return () => {
      descartado = true;
      cancelAnimationFrame(quadro);
      observador.disconnect();
      cena.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const materiais = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        materiais.forEach((material) => {
          Object.values(material).forEach((valor) => valor?.isTexture && valor.dispose());
          material.dispose();
        });
      });
      cena.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className={`carro3d carro3d--${estado}`} ref={hostRef} role="img" aria-label="Carro esportivo em 3D que se desmonta e remonta conforme a rolagem">
    {estado === "carregando" && <div className="carro3d__carregando" aria-live="polite">
      <span>Montando o carro… {Math.round(carregado * 100)}%</span>
      <div className="carro3d__barra"><i style={{ transform: `scaleX(${carregado})` }} /></div>
    </div>}
    {estado === "erro" && <img className="carro3d__alternativa" src="/assets/oficina-login.png" alt="" />}
  </div>;
}
