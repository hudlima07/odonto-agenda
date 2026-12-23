package com.odontoagenda.backend.repository;

import com.odontoagenda.backend.model.Disponibilidade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;

public interface DisponibilidadeRepository extends JpaRepository<Disponibilidade, Long> {

    List<Disponibilidade> findByDentistaId(Long dentistaId);

    List<Disponibilidade> findByDentistaIdAndDiaSemana(Long dentistaId, DayOfWeek diaSemana);
}