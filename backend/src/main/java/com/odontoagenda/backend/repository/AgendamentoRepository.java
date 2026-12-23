package com.odontoagenda.backend.repository;

import com.odontoagenda.backend.model.Agendamento;
import com.odontoagenda.backend.model.StatusAgendamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {

    @Query("""
            SELECT COUNT(a) > 0
            FROM Agendamento a
            WHERE a.dentista.id = :dentistaId
              AND a.status <> com.odontoagenda.backend.model.StatusAgendamento.CANCELADO
              AND (:agendamentoIdExcluir IS NULL OR a.id <> :agendamentoIdExcluir)
              AND a.dataHoraInicio < :fim
              AND a.dataHoraFim > :inicio
            """)
    boolean existeConflitoHorario(
            @Param("dentistaId") Long dentistaId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim,
            @Param("agendamentoIdExcluir") Long agendamentoIdExcluir
    );

    List<Agendamento> findByDentistaIdAndDataHoraInicioBetweenAndStatusNotOrderByDataHoraInicioAsc(
            Long dentistaId,
            LocalDateTime inicioDia,
            LocalDateTime fimDia,
            StatusAgendamento statusExcluido
    );

    List<Agendamento> findByDentistaIdOrderByDataHoraInicioAsc(Long dentistaId);

    List<Agendamento> findByPacienteIdOrderByDataHoraInicioDesc(Long pacienteId);
}