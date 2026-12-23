package com.odontoagenda.backend.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public record AgendamentoRequest(
        @NotNull(message = "O ID do dentista é obrigatório.")
        Long dentistaId,

        @NotNull(message = "O ID do paciente é obrigatório.")
        Long pacienteId,

        @NotNull(message = "A data e hora de início são obrigatórias.")
        @Future(message = "O agendamento deve ser marcado para uma data e hora futura.")
        LocalDateTime dataHoraInicio,

        @NotEmpty(message = "Selecione pelo menos um procedimento.")
        List<Long> procedimentosIds,

        @Size(max = 500, message = "As observações devem ter no máximo 500 caracteres.")
        String observacoes
) {
}