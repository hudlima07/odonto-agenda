package com.odontoagenda.backend.controller;

import com.odontoagenda.backend.dto.RegistrarUsuarioRequest;
import com.odontoagenda.backend.dto.UsuarioResponse;
import com.odontoagenda.backend.repository.UsuarioRepository;
import com.odontoagenda.backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Gestão de colaboradores (usuários do sistema). Escrita restrita ao ADMIN no SecurityConfig.
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioRepository usuarioRepository;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<List<UsuarioResponse>> listar() {
        return ResponseEntity.ok(
                usuarioRepository.findAll().stream().map(UsuarioResponse::fromEntity).toList()
        );
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> criar(@Valid @RequestBody RegistrarUsuarioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.registrar(request).usuario());
    }
}
