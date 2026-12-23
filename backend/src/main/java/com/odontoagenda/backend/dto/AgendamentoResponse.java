package com.odontoagenda.backend.dto;

import com.odontoagenda.backend.model.Agendamento;
import com.odontoagenda.backend.model.StatusAgendamento;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

public record AgendamentoResponse(
        Long id,
        Long dentistaId,
        String dentistaNome,
        Long pacienteId,
        String pacienteNome,
        LocalDateTime dataHoraInicio,
        LocalDateTime dataHoraFim,
        Long duracaoTotalMinutos,
        StatusAgendamento status,
        BigDecimal valorTotal,
        String observacoes,
        List<ProcedimentoResponse> procedimentos
) {
    public static AgendamentoResponse fromEntity(Agendamento agendamento) {
        long duracaoMinutos = Duration.between(
                agendamento.getDataHoraInicio(),
                agendamento.getDataHoraFim()
        ).toMinutes();

        List<ProcedimentoResponse> procedimentos = agendamento.getProcedimentos().stream()
                .map(ProcedimentoResponse::fromEntity)
                .toList();

        return new AgendamentoResponse(
                agendamento.getId(),
                agendamento.getDentista().getId(),
                agendamento.getDentista().getNome(),
                agendamento.getPaciente().getId(),
                agendamento.getPaciente().getNome(),
                agendamento.getDataHoraInicio(),
                agendamento.getDataHoraFim(),
                duracaoMinutos,
                agendamento.getStatus(),
                agendamento.getValorTotal(),
                agendamento.getObservacoes(),
                procedimentos
        );
    }
}