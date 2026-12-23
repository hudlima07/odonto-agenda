package com.odontoagenda.backend.controller;

import com.odontoagenda.backend.dto.DisponibilidadeRequest;
import com.odontoagenda.backend.dto.DisponibilidadeResponse;
import com.odontoagenda.backend.service.DisponibilidadeService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
@Tag(name = "Disponibilidades", description = "Turnos semanais de atendimento dos dentistas")
@RestController
@RequestMapping("/api/disponibilidades")
@RequiredArgsConstructor
public class DisponibilidadeController {

    private final DisponibilidadeService disponibilidadeService;

    @GetMapping
    public ResponseEntity<List<DisponibilidadeResponse>> listar(
            @RequestParam(required = false) Long dentistaId
    ) {
        return ResponseEntity.ok(disponibilidadeService.listar(dentistaId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DisponibilidadeResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(disponibilidadeService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<DisponibilidadeResponse> criar(@Valid @RequestBody DisponibilidadeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(disponibilidadeService.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DisponibilidadeResponse> atualizar(
            @PathVariable Long id,
            @Valid @RequestBody DisponibilidadeRequest request
    ) {
        return ResponseEntity.ok(disponibilidadeService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        disponibilidadeService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}