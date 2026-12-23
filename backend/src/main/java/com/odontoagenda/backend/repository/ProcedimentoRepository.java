package com.odontoagenda.backend.repository;

import com.odontoagenda.backend.model.Procedimento;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProcedimentoRepository extends JpaRepository<Procedimento, Long> {
}