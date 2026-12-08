package school.sptech.glic.service;

import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import school.sptech.glic.dto.UsuarioAtualizacaoRequestDto;
import school.sptech.glic.dto.UsuarioCadastroRequestDto;
import school.sptech.glic.dto.UsuarioGestaoRequestDto;
import school.sptech.glic.dto.UsuarioLoginRequestDto;
import school.sptech.glic.dto.UsuarioResponseDto;
import school.sptech.glic.dto.UsuarioSenhaRequestDto;
import school.sptech.glic.entity.Usuario;
import school.sptech.glic.repository.UsuarioRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class UsuarioService {

    private static final Set<String> PERFIS = Set.of("ADMIN", "GERENTE", "FUNCIONARIO");

    private final UsuarioRepository usuarioRepository;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public UsuarioResponseDto autenticar(UsuarioLoginRequestDto dto) {
        // Senha em texto puro por enquanto; será revisto na migração para MySQL.
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(dto.getEmail().trim())
                .filter(encontrado -> encontrado.getSenha().equals(dto.getSenha()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos."));
        if (!Boolean.TRUE.equals(usuario.getAtivo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Esta conta está inativa.");
        }
        return new UsuarioResponseDto(usuario);
    }

    @Transactional
    public UsuarioResponseDto cadastrar(UsuarioCadastroRequestDto dto) {
        String email = dto.getEmail().trim();
        if (usuarioRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um usuário com este e-mail.");
        }
        Usuario usuario = new Usuario(dto.getNome().trim(), email, dto.getSenha(), "FUNCIONARIO", true, LocalDateTime.now());
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponseDto atualizar(Integer id, UsuarioAtualizacaoRequestDto dto) {
        Usuario usuario = encontrar(id);
        String email = dto.getEmail().trim();
        // O próprio usuário pode manter o e-mail atual; só conflita se pertencer a outro usuário.
        boolean emailEmUso = usuarioRepository.findByEmailIgnoreCase(email)
                .filter(existente -> !existente.getIdUsuario().equals(id))
                .isPresent();
        if (emailEmUso) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um usuário com este e-mail.");
        }
        usuario.setNome(dto.getNome().trim());
        usuario.setEmail(email);
        usuario.setFoto(normalizarOpcional(dto.getFoto()));
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    @Transactional
    public void atualizarSenha(Integer id, UsuarioSenhaRequestDto dto) {
        Usuario usuario = encontrar(id);
        if (!usuario.getSenha().equals(dto.getSenhaAtual())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "A senha atual está incorreta.");
        }
        usuario.setSenha(dto.getSenhaNova());
        usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponseDto> listar() {
        return usuarioRepository.findAll(Sort.by("nome")).stream().map(UsuarioResponseDto::new).toList();
    }

    @Transactional
    public UsuarioResponseDto criarPelaGestao(UsuarioGestaoRequestDto dto) {
        String email = dto.getEmail().trim();
        if (usuarioRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um usuário com este e-mail.");
        }
        if (dto.getSenha() == null || dto.getSenha().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha é obrigatória.");
        }
        boolean ativo = dto.getAtivo() == null || dto.getAtivo();
        Usuario usuario = new Usuario(dto.getNome().trim(), email, dto.getSenha(), perfilValido(dto.getPerfil()), ativo, LocalDateTime.now());
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    /** Edita nome, e-mail, perfil, status e, se informada, redefine a senha. A foto não é alterada. */
    @Transactional
    public UsuarioResponseDto atualizarPelaGestao(Integer id, UsuarioGestaoRequestDto dto) {
        Usuario usuario = encontrar(id);
        String email = dto.getEmail().trim();
        boolean emailEmUso = usuarioRepository.findByEmailIgnoreCase(email)
                .filter(existente -> !existente.getIdUsuario().equals(id))
                .isPresent();
        if (emailEmUso) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um usuário com este e-mail.");
        }
        String perfil = perfilValido(dto.getPerfil());
        boolean ativo = dto.getAtivo() == null ? Boolean.TRUE.equals(usuario.getAtivo()) : dto.getAtivo();
        garantirAdministradorAtivo(usuario, perfil, ativo);
        usuario.setNome(dto.getNome().trim());
        usuario.setEmail(email);
        usuario.setPerfil(perfil);
        usuario.setAtivo(ativo);
        if (dto.getSenha() != null && !dto.getSenha().isBlank()) usuario.setSenha(dto.getSenha());
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponseDto alterarStatus(Integer id, boolean ativo) {
        Usuario usuario = encontrar(id);
        garantirAdministradorAtivo(usuario, usuario.getPerfil(), ativo);
        usuario.setAtivo(ativo);
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponseDto alterarPerfil(Integer id, String perfil) {
        String normalizado = perfilValido(perfil);
        Usuario usuario = encontrar(id);
        garantirAdministradorAtivo(usuario, normalizado, Boolean.TRUE.equals(usuario.getAtivo()));
        usuario.setPerfil(normalizado);
        return new UsuarioResponseDto(usuarioRepository.save(usuario));
    }

    private String perfilValido(String perfil) {
        String normalizado = perfil == null ? "" : perfil.trim().toUpperCase();
        if (!PERFIS.contains(normalizado)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Perfil inválido. Use ADMIN, GERENTE ou FUNCIONARIO.");
        }
        return normalizado;
    }

    /** Impede que a alteração deixe o sistema sem nenhum administrador ativo. */
    private void garantirAdministradorAtivo(Usuario usuario, String novoPerfil, boolean novoAtivo) {
        boolean eraAdminAtivo = "ADMIN".equals(usuario.getPerfil()) && Boolean.TRUE.equals(usuario.getAtivo());
        boolean continuaAdminAtivo = "ADMIN".equals(novoPerfil) && novoAtivo;
        if (eraAdminAtivo && !continuaAdminAtivo && usuarioRepository.countByPerfilAndAtivoTrue("ADMIN") <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "O sistema precisa de pelo menos um administrador ativo.");
        }
    }

    private Usuario encontrar(Integer id) {
        return usuarioRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
    }

    private String normalizarOpcional(String valor) {
        if (valor == null || valor.isBlank()) return null;
        return valor.trim();
    }
}
