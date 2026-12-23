package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.AuthResponse;
import com.odontoagenda.backend.dto.LoginRequest;
import com.odontoagenda.backend.dto.RegistrarUsuarioRequest;
import com.odontoagenda.backend.dto.UsuarioResponse;
import com.odontoagenda.backend.exception.ConflitoException;
import com.odontoagenda.backend.model.PerfilUsuario;
import com.odontoagenda.backend.model.Usuario;
import com.odontoagenda.backend.repository.UsuarioRepository;
import com.odontoagenda.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse registrar(RegistrarUsuarioRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();

        if (usuarioRepository.existsByEmail(emailNormalizado)) {
            throw new ConflitoException("Já existe um usuário cadastrado com este e-mail.");
        }

        Usuario usuario = Usuario.builder()
                .nome(request.nome().trim())
                .email(emailNormalizado)
                .senha(passwordEncoder.encode(request.senha()))
                .perfil(request.perfil() != null ? request.perfil() : PerfilUsuario.RECEPCIONISTA)
                .ativo(true)
                .build();

        Usuario salvo = usuarioRepository.save(usuario);
        String token = jwtService.gerarToken(salvo);

        return AuthResponse.of(token, UsuarioResponse.fromEntity(salvo));
    }

    public AuthResponse login(LoginRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(emailNormalizado, request.senha())
        );

        Usuario usuario = (Usuario) authentication.getPrincipal();
        String token = jwtService.gerarToken(usuario);

        return AuthResponse.of(token, UsuarioResponse.fromEntity(usuario));
    }
}