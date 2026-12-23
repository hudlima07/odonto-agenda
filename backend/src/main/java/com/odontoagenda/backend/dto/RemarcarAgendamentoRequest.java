package com.odontoagenda.backend.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record RemarcarAgendamentoRequest(
        @NotNull(message = "A nova data e hora de início são obrigatórias.")
        @Future(message = "A nova data e hora devem estar no futuro.")
        LocalDateTime novaDataHoraInicio,

        @Size(max = 500, message = "As observações devem ter no máximo 500 caracteres.")
        String observacoes
) {
}