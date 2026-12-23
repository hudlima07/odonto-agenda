package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.DisponibilidadeRequest;
import com.odontoagenda.backend.dto.DisponibilidadeResponse;
import com.odontoagenda.backend.exception.ConflitoException;
import com.odontoagenda.backend.exception.RecursoNaoEncontradoException;
import com.odontoagenda.backend.exception.RegraNegocioException;
import com.odontoagenda.backend.model.Dentista;
import com.odontoagenda.backend.model.Disponibilidade;
import com.odontoagenda.backend.repository.DisponibilidadeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DisponibilidadeService {

    private final DisponibilidadeRepository disponibilidadeRepository;
    private final DentistaService dentistaService;

    @Transactional(readOnly = true)
    public List<DisponibilidadeResponse> listar(Long dentistaId) {
        List<Disponibilidade> disponibilidades = (dentistaId != null)
                ? disponibilidadeRepository.findByDentistaId(dentistaId)
                : disponibilidadeRepository.findAll();

        return disponibilidades.stream()
                .map(DisponibilidadeResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public DisponibilidadeResponse buscarPorId(Long id) {
        return DisponibilidadeResponse.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional
    public DisponibilidadeResponse criar(DisponibilidadeRequest request) {
        Dentista dentista = dentistaService.buscarEntidadePorId(request.dentistaId());
        validarHorario(dentista, request.diaSemana(), request.horaInicio(), request.horaFim(), null);

        Disponibilidade disponibilidade = Disponibilidade.builder()
                .dentista(dentista)
                .diaSemana(request.diaSemana())
                .horaInicio(request.horaInicio())
                .horaFim(request.horaFim())
                .build();

        return DisponibilidadeResponse.fromEntity(disponibilidadeRepository.save(disponibilidade));
    }

    @Transactional
    public DisponibilidadeResponse atualizar(Long id, DisponibilidadeRequest request) {
        Disponibilidade disponibilidade = buscarEntidadePorId(id);
        Dentista dentista = dentistaService.buscarEntidadePorId(request.dentistaId());
        validarHorario(dentista, request.diaSemana(), request.horaInicio(), request.horaFim(), id);

        disponibilidade.setDentista(dentista);
        disponibilidade.setDiaSemana(request.diaSemana());
        disponibilidade.setHoraInicio(request.horaInicio());
        disponibilidade.setHoraFim(request.horaFim());

        return DisponibilidadeResponse.fromEntity(disponibilidadeRepository.save(disponibilidade));
    }

    @Transactional
    public void deletar(Long id) {
        Disponibilidade disponibilidade = buscarEntidadePorId(id);
        disponibilidadeRepository.delete(disponibilidade);
    }

    private void validarHorario(
            Dentista dentista,
            DayOfWeek diaSemana,
            LocalTime horaInicio,
            LocalTime horaFim,
            Long idExcluir
    ) {
        if (!Boolean.TRUE.equals(dentista.getAtivo())) {
            throw new RegraNegocioException("Não é possível cadastrar disponibilidade para um dentista inativo.");
        }
        if (!horaInicio.isBefore(horaFim)) {
            throw new RegraNegocioException("A hora de início deve ser anterior à hora de fim.");
        }

        List<Disponibilidade> existentes = disponibilidadeRepository
                .findByDentistaIdAndDiaSemana(dentista.getId(), diaSemana);

        boolean temSobreposicao = existentes.stream()
                .filter(d -> idExcluir == null || !d.getId().equals(idExcluir))
                .anyMatch(d -> d.getHoraInicio().isBefore(horaFim) && d.getHoraFim().isAfter(horaInicio));

        if (temSobreposicao) {
            throw new ConflitoException("Já existe uma disponibilidade cadastrada que sobrepõe este horário.");
        }
    }

    private Disponibilidade buscarEntidadePorId(Long id) {
        return disponibilidadeRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Disponibilidade não encontrada com ID: " + id));
    }
}