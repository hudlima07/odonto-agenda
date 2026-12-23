package com.odontoagenda.backend.dto;

import com.odontoagenda.backend.model.Disponibilidade;

import java.time.DayOfWeek;
import java.time.LocalTime;

public record DisponibilidadeResponse(
        Long id,
        Long dentistaId,
        String dentistaNome,
        DayOfWeek diaSemana,
        LocalTime horaInicio,
        LocalTime horaFim
) {
    public static DisponibilidadeResponse fromEntity(Disponibilidade disponibilidade) {
        return new DisponibilidadeResponse(
                disponibilidade.getId(),
                disponibilidade.getDentista().getId(),
                disponibilidade.getDentista().getNome(),
                disponibilidade.getDiaSemana(),
                disponibilidade.getHoraInicio(),
                disponibilidade.getHoraFim()
        );
    }
}