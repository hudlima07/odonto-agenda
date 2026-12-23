package com.odontoagenda.backend.controller;

import com.odontoagenda.backend.dto.AgendamentoRequest;
import com.odontoagenda.backend.dto.AgendamentoResponse;
import com.odontoagenda.backend.dto.HorarioDisponivelResponse;
import com.odontoagenda.backend.dto.RemarcarAgendamentoRequest;
import com.odontoagenda.backend.service.AgendamentoService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@Tag(name = "Agendamentos", description = "Marcação, remarcação, ciclo de vida e busca de horários livres")
@RestController
@RequestMapping("/api/agendamentos")
@RequiredArgsConstructor
public class AgendamentoController {

    private final AgendamentoService agendamentoService;

    @GetMapping
    public ResponseEntity<List<AgendamentoResponse>> listar(
            @RequestParam(required = false) Long dentistaId,
            @RequestParam(required = false) Long pacienteId
    ) {
        return ResponseEntity.ok(agendamentoService.listar(dentistaId, pacienteId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AgendamentoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(agendamentoService.buscarPorId(id));
    }

    @GetMapping("/horarios-livres")
    public ResponseEntity<List<HorarioDisponivelResponse>> buscarHorariosLivres(
            @RequestParam Long dentistaId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam(required = false) List<Long> procedimentosIds
    ) {
        return ResponseEntity.ok(agendamentoService.buscarHorariosLivres(dentistaId, data, procedimentosIds));
    }

    @PostMapping
    public ResponseEntity<AgendamentoResponse> criar(@Valid @RequestBody AgendamentoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(agendamentoService.criar(request));
    }

    @PatchMapping("/{id}/remarcar")
    public ResponseEntity<AgendamentoResponse> remarcar(
            @PathVariable Long id,
            @Valid @RequestBody RemarcarAgendamentoRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.remarcar(id, request));
    }

    @PatchMapping("/{id}/confirmar")
    public ResponseEntity<AgendamentoResponse> confirmar(@PathVariable Long id) {
        return ResponseEntity.ok(agendamentoService.confirmar(id));
    }

    @PatchMapping("/{id}/concluir")
    public ResponseEntity<AgendamentoResponse> concluir(@PathVariable Long id) {
        return ResponseEntity.ok(agendamentoService.concluir(id));
    }

    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<AgendamentoResponse> cancelar(@PathVariable Long id) {
        return ResponseEntity.ok(agendamentoService.cancelar(id));
    }
}