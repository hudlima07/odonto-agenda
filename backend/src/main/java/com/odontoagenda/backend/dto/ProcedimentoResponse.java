package com.odontoagenda.backend.dto;

import com.odontoagenda.backend.model.Procedimento;

import java.math.BigDecimal;

public record ProcedimentoResponse(
        Long id,
        String nome,
        String descricao,
        Integer duracaoMinutos,
        BigDecimal preco
) {
    public static ProcedimentoResponse fromEntity(Procedimento procedimento) {
        return new ProcedimentoResponse(
                procedimento.getId(),
                procedimento.getNome(),
                procedimento.getDescricao(),
                procedimento.getDuracaoMinutos(),
                procedimento.getPreco()
        );
    }
}