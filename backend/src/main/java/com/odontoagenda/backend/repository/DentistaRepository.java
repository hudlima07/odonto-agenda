package com.odontoagenda.backend.repository;

import com.odontoagenda.backend.model.Dentista;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DentistaRepository extends JpaRepository<Dentista, Long> {

    boolean existsByCro(String cro);

    boolean existsByEmail(String email);

    List<Dentista> findByAtivoTrue();
}