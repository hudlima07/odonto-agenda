package com.odontoagenda.backend.controller;

import com.odontoagenda.backend.dto.DentistaRequest;
import com.odontoagenda.backend.dto.DentistaResponse;
import com.odontoagenda.backend.service.DentistaService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
@Tag(name = "Dentistas", description = "Cadastro e gestão de dentistas")
@RestController
@RequestMapping("/api/dentistas")
@RequiredArgsConstructor
public class DentistaController {

    private final DentistaService dentistaService;

    @GetMapping
    public ResponseEntity<List<DentistaResponse>> listar(
            @RequestParam(required = false, defaultValue = "false") Boolean apenasAtivos
    ) {
        return ResponseEntity.ok(dentistaService.listarTodos(apenasAtivos));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DentistaResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(dentistaService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<DentistaResponse> criar(@Valid @RequestBody DentistaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dentistaService.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DentistaResponse> atualizar(
            @PathVariable Long id,
            @Valid @RequestBody DentistaRequest request
    ) {
        return ResponseEntity.ok(dentistaService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> inativar(@PathVariable Long id) {
        dentistaService.inativar(id);
        return ResponseEntity.noContent().build();
    }
}