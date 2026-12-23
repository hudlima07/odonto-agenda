package com.odontoagenda.backend.service;

import com.odontoagenda.backend.dto.AgendamentoRequest;
import com.odontoagenda.backend.dto.AgendamentoResponse;
import com.odontoagenda.backend.dto.HorarioDisponivelResponse;
import com.odontoagenda.backend.dto.RemarcarAgendamentoRequest;
import com.odontoagenda.backend.exception.ConflitoException;
import com.odontoagenda.backend.exception.RecursoNaoEncontradoException;
import com.odontoagenda.backend.exception.RegraNegocioException;
import com.odontoagenda.backend.model.Agendamento;
import com.odontoagenda.backend.model.Dentista;
import com.odontoagenda.backend.model.Disponibilidade;
import com.odontoagenda.backend.model.Paciente;
import com.odontoagenda.backend.model.Procedimento;
import com.odontoagenda.backend.model.StatusAgendamento;
import com.odontoagenda.backend.repository.AgendamentoRepository;
import com.odontoagenda.backend.repository.DisponibilidadeRepository;
import com.odontoagenda.backend.repository.ProcedimentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AgendamentoService {

    private static final int INTERVALO_GRADE_MINUTOS = 30;
    private static final int DURACAO_PADRAO_CONSULTA_MINUTOS = 30;
    private static final int ANTECEDENCIA_MINIMA_CANCELAMENTO_HORAS = 2;

    private final AgendamentoRepository agendamentoRepository;
    private final DisponibilidadeRepository disponibilidadeRepository;
    private final ProcedimentoRepository procedimentoRepository;
    private final DentistaService dentistaService;
    private final PacienteService pacienteService;

    @Transactional(readOnly = true)
    public List<AgendamentoResponse> listar(Long dentistaId, Long pacienteId) {
        List<Agendamento> agendamentos;

        if (dentistaId != null && pacienteId != null) {
            agendamentos = agendamentoRepository.findByDentistaIdOrderByDataHoraInicioAsc(dentistaId)
                    .stream()
                    .filter(a -> a.getPaciente().getId().equals(pacienteId))
                    .toList();
        } else if (dentistaId != null) {
            agendamentos = agendamentoRepository.findByDentistaIdOrderByDataHoraInicioAsc(dentistaId);
        } else if (pacienteId != null) {
            agendamentos = agendamentoRepository.findByPacienteIdOrderByDataHoraInicioDesc(pacienteId);
        } else {
            agendamentos = agendamentoRepository.findAll();
        }

        return agendamentos.stream()
                .map(AgendamentoResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public AgendamentoResponse buscarPorId(Long id) {
        return AgendamentoResponse.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional
    public AgendamentoResponse criar(AgendamentoRequest request) {
        Dentista dentista = dentistaService.buscarEntidadePorId(request.dentistaId());
        validarDentistaAtivo(dentista);

        Paciente paciente = pacienteService.buscarEntidadePorId(request.pacienteId());
        List<Procedimento> procedimentos = buscarProcedimentosValidados(request.procedimentosIds());

        int duracaoTotal = procedimentos.stream()
                .mapToInt(Procedimento::getDuracaoMinutos)
                .sum();

        BigDecimal valorTotal = procedimentos.stream()
                .map(Procedimento::getPreco)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDateTime inicio = request.dataHoraInicio();
        LocalDateTime fim = inicio.plusMinutes(duracaoTotal);

        validarDentroDaDisponibilidade(dentista.getId(), inicio, fim);
        validarSemConflito(dentista.getId(), inicio, fim, null);

        Agendamento agendamento = Agendamento.builder()
                .dentista(dentista)
                .paciente(paciente)
                .dataHoraInicio(inicio)
                .dataHoraFim(fim)
                .status(StatusAgendamento.AGENDADO)
                .valorTotal(valorTotal)
                .observacoes(request.observacoes())
                .procedimentos(new ArrayList<>(procedimentos))
                .build();

        return AgendamentoResponse.fromEntity(agendamentoRepository.save(agendamento));
    }

    @Transactional
    public AgendamentoResponse remarcar(Long id, RemarcarAgendamentoRequest request) {
        Agendamento agendamento = buscarEntidadePorId(id);

        if (agendamento.getStatus() == StatusAgendamento.CANCELADO
                || agendamento.getStatus() == StatusAgendamento.CONCLUIDO) {
            throw new RegraNegocioException(
                    "Não é possível remarcar um agendamento com status " + agendamento.getStatus() + "."
            );
        }

        validarDentistaAtivo(agendamento.getDentista());

        long duracaoTotal = Duration.between(
                agendamento.getDataHoraInicio(),
                agendamento.getDataHoraFim()
        ).toMinutes();

        LocalDateTime novoInicio = request.novaDataHoraInicio();
        LocalDateTime novoFim = novoInicio.plusMinutes(duracaoTotal);

        validarDentroDaDisponibilidade(agendamento.getDentista().getId(), novoInicio, novoFim);
        validarSemConflito(agendamento.getDentista().getId(), novoInicio, novoFim, agendamento.getId());

        agendamento.setDataHoraInicio(novoInicio);
        agendamento.setDataHoraFim(novoFim);
        agendamento.setStatus(StatusAgendamento.AGENDADO);

        if (request.observacoes() != null) {
            agendamento.setObservacoes(request.observacoes());
        }

        return AgendamentoResponse.fromEntity(agendamentoRepository.save(agendamento));
    }

    @Transactional
    public AgendamentoResponse confirmar(Long id) {
        Agendamento agendamento = buscarEntidadePorId(id);

        if (agendamento.getStatus() != StatusAgendamento.AGENDADO) {
            throw new RegraNegocioException(
                    "Apenas agendamentos com status AGENDADO podem ser confirmados."
            );
        }

        agendamento.setStatus(StatusAgendamento.CONFIRMADO);
        return AgendamentoResponse.fromEntity(agendamentoRepository.save(agendamento));
    }

    @Transactional
    public AgendamentoResponse concluir(Long id) {
        Agendamento agendamento = buscarEntidadePorId(id);

        if (agendamento.getStatus() != StatusAgendamento.AGENDADO
                && agendamento.getStatus() != StatusAgendamento.CONFIRMADO) {
            throw new RegraNegocioException(
                    "Não é possível concluir um agendamento com status " + agendamento.getStatus() + "."
            );
        }

        agendamento.setStatus(StatusAgendamento.CONCLUIDO);
        return AgendamentoResponse.fromEntity(agendamentoRepository.save(agendamento));
    }

    @Transactional
    public AgendamentoResponse cancelar(Long id) {
        Agendamento agendamento = buscarEntidadePorId(id);

        if (agendamento.getStatus() == StatusAgendamento.CANCELADO) {
            throw new RegraNegocioException("Este agendamento já está cancelado.");
        }
        if (agendamento.getStatus() == StatusAgendamento.CONCLUIDO) {
            throw new RegraNegocioException("Não é possível cancelar um agendamento já concluído.");
        }

        LocalDateTime limiteCancelamento = agendamento.getDataHoraInicio()
                .minusHours(ANTECEDENCIA_MINIMA_CANCELAMENTO_HORAS);

        if (LocalDateTime.now().isAfter(limiteCancelamento)) {
            throw new RegraNegocioException(
                    "O cancelamento deve ser feito com no mínimo "
                            + ANTECEDENCIA_MINIMA_CANCELAMENTO_HORAS + " horas de antecedência."
            );
        }

        agendamento.setStatus(StatusAgendamento.CANCELADO);
        return AgendamentoResponse.fromEntity(agendamentoRepository.save(agendamento));
    }

    @Transactional(readOnly = true)
    public List<HorarioDisponivelResponse> buscarHorariosLivres(
            Long dentistaId,
            LocalDate data,
            List<Long> procedimentosIds
    ) {
        Dentista dentista = dentistaService.buscarEntidadePorId(dentistaId);
        validarDentistaAtivo(dentista);

        if (data.isBefore(LocalDate.now())) {
            throw new RegraNegocioException("Não é possível consultar horários livres em datas passadas.");
        }

        int duracaoTotal = DURACAO_PADRAO_CONSULTA_MINUTOS;
        if (procedimentosIds != null && !procedimentosIds.isEmpty()) {
            List<Procedimento> procedimentos = buscarProcedimentosValidados(procedimentosIds);
            duracaoTotal = procedimentos.stream()
                    .mapToInt(Procedimento::getDuracaoMinutos)
                    .sum();
        }

        List<Disponibilidade> turnos = disponibilidadeRepository
                .findByDentistaIdAndDiaSemana(dentistaId, data.getDayOfWeek())
                .stream()
                .sorted(Comparator.comparing(Disponibilidade::getHoraInicio))
                .toList();

        if (turnos.isEmpty()) {
            return List.of();
        }

        List<Agendamento> ocupados = agendamentoRepository
                .findByDentistaIdAndDataHoraInicioBetweenAndStatusNotOrderByDataHoraInicioAsc(
                        dentistaId,
                        data.atStartOfDay(),
                        data.atTime(LocalTime.MAX),
                        StatusAgendamento.CANCELADO
                );

        LocalDateTime agora = LocalDateTime.now();
        List<HorarioDisponivelResponse> livres = new ArrayList<>();

        for (Disponibilidade turno : turnos) {
            LocalDateTime slotInicio = LocalDateTime.of(data, turno.getHoraInicio());
            LocalDateTime limiteTurno = LocalDateTime.of(data, turno.getHoraFim());

            while (!slotInicio.plusMinutes(duracaoTotal).isAfter(limiteTurno)) {
                LocalDateTime inicioAtual = slotInicio;
                LocalDateTime fimAtual = inicioAtual.plusMinutes(duracaoTotal);

                boolean horarioPassado = !inicioAtual.isAfter(agora);
                boolean temConflito = ocupados.stream().anyMatch(
                        a -> a.getDataHoraInicio().isBefore(fimAtual) && a.getDataHoraFim().isAfter(inicioAtual)
                );

                if (!horarioPassado && !temConflito) {
                    livres.add(new HorarioDisponivelResponse(
                            inicioAtual.toLocalTime(),
                            fimAtual.toLocalTime()
                    ));
                }

                slotInicio = slotInicio.plusMinutes(INTERVALO_GRADE_MINUTOS);
            }
        }

        return livres;
    }

    private void validarDentistaAtivo(Dentista dentista) {
        if (!Boolean.TRUE.equals(dentista.getAtivo())) {
            throw new RegraNegocioException("O dentista selecionado está inativo.");
        }
    }

    private List<Procedimento> buscarProcedimentosValidados(List<Long> ids) {
        Set<Long> idsUnicos = new LinkedHashSet<>(ids);
        List<Procedimento> procedimentos = procedimentoRepository.findAllById(idsUnicos);

        if (procedimentos.size() != idsUnicos.size()) {
            throw new RecursoNaoEncontradoException("Um ou mais procedimentos informados não foram encontrados.");
        }

        return procedimentos;
    }

    private void validarDentroDaDisponibilidade(Long dentistaId, LocalDateTime inicio, LocalDateTime fim) {
        if (!inicio.toLocalDate().equals(fim.toLocalDate())) {
            throw new RegraNegocioException("O agendamento deve começar e terminar no mesmo dia.");
        }

        DayOfWeek diaSemana = inicio.getDayOfWeek();
        LocalTime horaInicio = inicio.toLocalTime();
        LocalTime horaFim = fim.toLocalTime();

        List<Disponibilidade> turnos = disponibilidadeRepository.findByDentistaIdAndDiaSemana(dentistaId, diaSemana);

        boolean cabeEmAlgumTurno = turnos.stream().anyMatch(
                t -> !horaInicio.isBefore(t.getHoraInicio()) && !horaFim.isAfter(t.getHoraFim())
        );

        if (!cabeEmAlgumTurno) {
            throw new RegraNegocioException(
                    "O horário solicitado está fora da disponibilidade do dentista para " + diaSemana + "."
            );
        }
    }

    private void validarSemConflito(
            Long dentistaId,
            LocalDateTime inicio,
            LocalDateTime fim,
            Long agendamentoIdExcluir
    ) {
        boolean conflito = agendamentoRepository.existeConflitoHorario(
                dentistaId, inicio, fim, agendamentoIdExcluir
        );

        if (conflito) {
            throw new ConflitoException("Já existe um agendamento marcado para este dentista nesse horário.");
        }
    }

    private Agendamento buscarEntidadePorId(Long id) {
        return agendamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Agendamento não encontrado com ID: " + id));
    }
}