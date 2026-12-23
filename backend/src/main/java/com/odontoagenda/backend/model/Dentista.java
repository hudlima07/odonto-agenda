package com.odontoagenda.backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "dentistas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
public class Dentista {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, unique = true, length = 120)
    private String email;

    @Column(nullable = false, unique = true, length = 20)
    private String cro;

    @Column(nullable = false, length = 20)
    private String telefone;

    @Builder.Default
    @Column(nullable = false)
    private Boolean ativo = true;
}