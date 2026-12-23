package com.odontoagenda.backend.dto;

import com.odontoagenda.backend.model.Dentista;

public record DentistaResponse(
        Long id,
        String nome,
        String email,
        String cro,
        String telefone,
        Boolean ativo
) {
    public static DentistaResponse fromEntity(Dentista dentista) {
        return new DentistaResponse(
                dentista.getId(),
                dentista.getNome(),
                dentista.getEmail(),
                dentista.getCro(),
                dentista.getTelefone(),
                dentista.getAtivo()
        );
    }
}