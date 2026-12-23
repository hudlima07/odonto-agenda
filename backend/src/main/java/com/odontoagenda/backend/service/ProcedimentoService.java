package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.ProcedimentoRequest;
import com.odontoagenda.backend.dto.ProcedimentoResponse;
import com.odontoagenda.backend.exception.RecursoNaoEncontradoException;
import com.odontoagenda.backend.model.Procedimento;
import com.odontoagenda.backend.repository.ProcedimentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProcedimentoService {

    private final ProcedimentoRepository procedimentoRepository;

    @Transactional(readOnly = true)
    public List<ProcedimentoResponse> listarTodos() {
        return procedimentoRepository.findAll().stream()
                .map(ProcedimentoResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProcedimentoResponse buscarPorId(Long id) {
        return ProcedimentoResponse.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional
    public ProcedimentoResponse criar(ProcedimentoRequest request) {
        Procedimento procedimento = Procedimento.builder()
                .nome(request.nome())
                .descricao(request.descricao())
                .duracaoMinutos(request.duracaoMinutos())
                .preco(request.preco())
                .build();

        return ProcedimentoResponse.fromEntity(procedimentoRepository.save(procedimento));
    }

    @Transactional
    public ProcedimentoResponse atualizar(Long id, ProcedimentoRequest request) {
        Procedimento procedimento = buscarEntidadePorId(id);

        procedimento.setNome(request.nome());
        procedimento.setDescricao(request.descricao());
        procedimento.setDuracaoMinutos(request.duracaoMinutos());
        procedimento.setPreco(request.preco());

        return ProcedimentoResponse.fromEntity(procedimentoRepository.save(procedimento));
    }

    @Transactional
    public void deletar(Long id) {
        Procedimento procedimento = buscarEntidadePorId(id);
        procedimentoRepository.delete(procedimento);
    }

    public Procedimento buscarEntidadePorId(Long id) {
        return procedimentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Procedimento não encontrado com ID: " + id));
    }
}