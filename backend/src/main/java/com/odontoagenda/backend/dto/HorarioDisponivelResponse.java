package com.odontoagenda.backend.dto;

import java.time.LocalTime;

public record HorarioDisponivelResponse(
        LocalTime inicio,
        LocalTime fim

) {
}