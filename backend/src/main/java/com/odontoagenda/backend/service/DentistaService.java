package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.DentistaRequest;
import com.odontoagenda.backend.dto.DentistaResponse;
import com.odontoagenda.backend.exception.ConflitoException;
import com.odontoagenda.backend.exception.RecursoNaoEncontradoException;
import com.odontoagenda.backend.model.Dentista;
import com.odontoagenda.backend.repository.DentistaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DentistaService {

    private final DentistaRepository dentistaRepository;

    @Transactional(readOnly = true)
    public List<DentistaResponse> listarTodos(Boolean apenasAtivos) {
        List<Dentista> dentistas = Boolean.TRUE.equals(apenasAtivos)
                ? dentistaRepository.findByAtivoTrue()
                : dentistaRepository.findAll();

        return dentistas.stream()
                .map(DentistaResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public DentistaResponse buscarPorId(Long id) {
        return DentistaResponse.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional
    public DentistaResponse criar(DentistaRequest request) {
        if (dentistaRepository.existsByCro(request.cro())) {
            throw new ConflitoException("Já existe um dentista cadastrado com este CRO.");
        }
        if (dentistaRepository.existsByEmail(request.email())) {
            throw new ConflitoException("Já existe um dentista cadastrado com este e-mail.");
        }

        Dentista dentista = Dentista.builder()
                .nome(request.nome())
                .email(request.email())
                .cro(request.cro())
                .telefone(request.telefone())
                .ativo(true)
                .build();

        return DentistaResponse.fromEntity(dentistaRepository.save(dentista));
    }

    @Transactional
    public DentistaResponse atualizar(Long id, DentistaRequest request) {
        Dentista dentista = buscarEntidadePorId(id);

        if (!dentista.getCro().equals(request.cro()) && dentistaRepository.existsByCro(request.cro())) {
            throw new ConflitoException("Já existe um dentista cadastrado com este CRO.");
        }
        if (!dentista.getEmail().equals(request.email()) && dentistaRepository.existsByEmail(request.email())) {
            throw new ConflitoException("Já existe um dentista cadastrado com este e-mail.");
        }

        dentista.setNome(request.nome());
        dentista.setEmail(request.email());
        dentista.setCro(request.cro());
        dentista.setTelefone(request.telefone());

        return DentistaResponse.fromEntity(dentistaRepository.save(dentista));
    }

    @Transactional
    public void inativar(Long id) {
        Dentista dentista = buscarEntidadePorId(id);
        dentista.setAtivo(false);
        dentistaRepository.save(dentista);
    }

    public Dentista buscarEntidadePorId(Long id) {
        return dentistaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Dentista não encontrado com ID: " + id));
    }
}