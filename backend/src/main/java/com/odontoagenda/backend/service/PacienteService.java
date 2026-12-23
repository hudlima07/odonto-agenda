package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.PacienteRequest;
import com.odontoagenda.backend.dto.PacienteResponse;
import com.odontoagenda.backend.exception.ConflitoException;
import com.odontoagenda.backend.exception.RecursoNaoEncontradoException;
import com.odontoagenda.backend.model.Paciente;
import com.odontoagenda.backend.repository.PacienteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PacienteService {

    private final PacienteRepository pacienteRepository;

    @Transactional(readOnly = true)
    public List<PacienteResponse> listarTodos() {
        return pacienteRepository.findAll().stream()
                .map(PacienteResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteResponse buscarPorId(Long id) {
        return PacienteResponse.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional
    public PacienteResponse criar(PacienteRequest request) {
        if (pacienteRepository.existsByCpf(request.cpf())) {
            throw new ConflitoException("Já existe um paciente cadastrado com este CPF.");
        }
        if (pacienteRepository.existsByEmail(request.email())) {
            throw new ConflitoException("Já existe um paciente cadastrado com este e-mail.");
        }

        Paciente paciente = Paciente.builder()
                .nome(request.nome())
                .email(request.email())
                .cpf(request.cpf())
                .telefone(request.telefone())
                .dataNascimento(request.dataNascimento())
                .build();

        return PacienteResponse.fromEntity(pacienteRepository.save(paciente));
    }

    @Transactional
    public PacienteResponse atualizar(Long id, PacienteRequest request) {
        Paciente paciente = buscarEntidadePorId(id);

        if (!paciente.getCpf().equals(request.cpf()) && pacienteRepository.existsByCpf(request.cpf())) {
            throw new ConflitoException("Já existe um paciente cadastrado com este CPF.");
        }
        if (!paciente.getEmail().equals(request.email()) && pacienteRepository.existsByEmail(request.email())) {
            throw new ConflitoException("Já existe um paciente cadastrado com este e-mail.");
        }

        paciente.setNome(request.nome());
        paciente.setEmail(request.email());
        paciente.setCpf(request.cpf());
        paciente.setTelefone(request.telefone());
        paciente.setDataNascimento(request.dataNascimento());

        return PacienteResponse.fromEntity(pacienteRepository.save(paciente));
    }

    @Transactional
    public void deletar(Long id) {
        Paciente paciente = buscarEntidadePorId(id);
        pacienteRepository.delete(paciente);
    }

    public Paciente buscarEntidadePorId(Long id) {
        return pacienteRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Paciente não encontrado com ID: " + id));
    }
}