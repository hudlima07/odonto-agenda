package com.odontoagenda.backend.dto;

import com.odontoagenda.backend.model.Paciente;

import java.time.LocalDate;

public record PacienteResponse(
        Long id,
        String nome,
        String email,
        String cpf,
        String telefone,
        LocalDate dataNascimento
) {
    public static PacienteResponse fromEntity(Paciente paciente) {
        return new PacienteResponse(
                paciente.getId(),
                paciente.getNome(),
                paciente.getEmail(),
                paciente.getCpf(),
                paciente.getTelefone(),
                paciente.getDataNascimento()
        );
    }
}