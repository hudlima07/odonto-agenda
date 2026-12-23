package com.odontoagenda.backend.config;

import com.odontoagenda.backend.model.*;
import com.odontoagenda.backend.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final DentistaRepository dentistaRepository;
    private final PacienteRepository pacienteRepository;
    private final ProcedimentoRepository procedimentoRepository;
    private final DisponibilidadeRepository disponibilidadeRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (usuarioRepository.count() == 0) {
            usuarioRepository.saveAll(List.of(
                    Usuario.builder()
                            .nome("Administrador OdontoAgenda")
                            .email("admin@odontoagenda.com")
                            .senha(passwordEncoder.encode("123456"))
                            .perfil(PerfilUsuario.ADMIN)
                            .ativo(true)
                            .build(),
                    Usuario.builder()
                            .nome("Recepção Clínica")
                            .email("recepcao@odontoagenda.com")
                            .senha(passwordEncoder.encode("123456"))
                            .perfil(PerfilUsuario.RECEPCIONISTA)
                            .ativo(true)
                            .build()
            ));
            log.info("Seeder: Usuários padrão criados (admin@odontoagenda.com / 123456).");
        }

        if (dentistaRepository.count() == 0) {
            Dentista draAna = dentistaRepository.save(Dentista.builder()
                    .nome("Dra. Ana Beatriz Costa")
                    .cro("CRO-DF 12345")
                    .telefone("(61) 99911-2233")
                    .email("ana.costa@odontoagenda.com")
                    .ativo(true)
                    .build());

            Dentista drCarlos = dentistaRepository.save(Dentista.builder()
                    .nome("Dr. Carlos Eduardo Lima")
                    .cro("CRO-DF 67890")
                    .telefone("(61) 99944-5566")
                    .email("carlos.lima@odontoagenda.com")
                    .ativo(true)
                    .build());

            disponibilidadeRepository.saveAll(List.of(
                    Disponibilidade.builder().dentista(draAna).diaSemana(DayOfWeek.MONDAY)
                            .horaInicio(LocalTime.of(8, 0)).horaFim(LocalTime.of(12, 0)).build(),
                    Disponibilidade.builder().dentista(draAna).diaSemana(DayOfWeek.WEDNESDAY)
                            .horaInicio(LocalTime.of(14, 0)).horaFim(LocalTime.of(18, 0)).build(),
                    Disponibilidade.builder().dentista(drCarlos).diaSemana(DayOfWeek.TUESDAY)
                            .horaInicio(LocalTime.of(8, 0)).horaFim(LocalTime.of(12, 0)).build(),
                    Disponibilidade.builder().dentista(drCarlos).diaSemana(DayOfWeek.THURSDAY)
                            .horaInicio(LocalTime.of(13, 0)).horaFim(LocalTime.of(17, 0)).build()
            ));
            log.info("Seeder: Dentistas e disponibilidades iniciais cadastrados.");
        }

        if (procedimentoRepository.count() == 0) {
            procedimentoRepository.saveAll(List.of(
                    Procedimento.builder()
                            .nome("Avaliação Clínica e Limpeza (Profilaxia)")
                            .descricao("Exame completo, remoção de tártaro e aplicação de flúor.")
                            .duracaoMinutos(30)
                            .preco(new BigDecimal("150.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Restauração em Resina Fotopolimerizável")
                            .descricao("Restauração estética de dente posterior ou anterior.")
                            .duracaoMinutos(60)
                            .preco(new BigDecimal("280.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Clareamento Dental em Consultório")
                            .descricao("Sessão de clareamento a laser com dessensibilização.")
                            .duracaoMinutos(60)
                            .preco(new BigDecimal("450.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Tratamento de Canal (Endodontia)")
                            .descricao("Tratamento endodôntico mecanizado em sessão única.")
                            .duracaoMinutos(90)
                            .preco(new BigDecimal("720.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Extração Simples")
                            .descricao("Remoção de dente com anestesia local.")
                            .duracaoMinutos(45)
                            .preco(new BigDecimal("250.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Extração de Siso")
                            .descricao("Cirurgia para remoção de terceiro molar.")
                            .duracaoMinutos(60)
                            .preco(new BigDecimal("600.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Implante Dentário")
                            .descricao("Instalação de implante de titânio.")
                            .duracaoMinutos(90)
                            .preco(new BigDecimal("2500.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Coroa de Porcelana")
                            .descricao("Prótese fixa estética sobre dente ou implante.")
                            .duracaoMinutos(60)
                            .preco(new BigDecimal("1200.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Aparelho Ortodôntico - Manutenção")
                            .descricao("Manutenção mensal do aparelho fixo.")
                            .duracaoMinutos(30)
                            .preco(new BigDecimal("180.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Radiografia Panorâmica")
                            .descricao("Exame de imagem panorâmico da arcada.")
                            .duracaoMinutos(15)
                            .preco(new BigDecimal("120.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Aplicação de Flúor")
                            .descricao("Prevenção contra cáries com flúor tópico.")
                            .duracaoMinutos(20)
                            .preco(new BigDecimal("80.00"))
                            .build(),
                    Procedimento.builder()
                            .nome("Tratamento de Gengivite")
                            .descricao("Raspagem e polimento para saúde gengival.")
                            .duracaoMinutos(45)
                            .preco(new BigDecimal("300.00"))
                            .build()
            ));
            log.info("Seeder: Catálogo de procedimentos cadastrado.");
        }

        if (pacienteRepository.count() == 0) {
            pacienteRepository.saveAll(List.of(
                    Paciente.builder()
                            .nome("Mariana Oliveira Santos")
                            .cpf("12345678901")
                            .telefone("(61) 98877-6655")
                            .email("mariana.santos@email.com")
                            .dataNascimento(LocalDate.of(1995, 5, 14))
                            .build(),
                    Paciente.builder()
                            .nome("Lucas Pereira Almeida")
                            .cpf("98765432100")
                            .telefone("(61) 98822-3344")
                            .email("lucas.almeida@email.com")
                            .dataNascimento(LocalDate.of(1988, 11, 22))
                            .build()
            ));
            log.info("Seeder: Pacientes de demonstração cadastrados.");
        }
    }
}