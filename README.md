# OdontoAgenda 🦷

**Site online:** https://odonto-agenda-chi.vercel.app - Logins de demonstração: admin@odontoagenda.com / 123456 (admin) e recepcao@odontoagenda.com / 123456 (recepção)

Sistema de gestão para clínicas odontológicas: agenda de atendimentos, pacientes, dentistas, procedimentos, colaboradores e faturamento, com controle de acesso por perfil.

## Funcionalidades

- **Agenda de atendimentos:** agendamento com verificação de disponibilidade do dentista, confirmação, remarcação e cancelamento.
- **Cadastros:** pacientes, dentistas, procedimentos e colaboradores.
- **Controle de acesso por perfil:** autenticação com JWT e permissões distintas para Administrador, Recepcionista e Dentista (detalhes abaixo).
- **Faturamento:** acompanhamento financeiro dos atendimentos (perfil Administrador).

## Perfis de acesso

| Perfil | Permissões |
|---|---|
| **Administrador** | Acesso total, incluindo colaboradores e faturamento |
| **Recepcionista** | Agenda atendimentos, confirma, remarca, cancela e cadastra pacientes |
| **Dentista** | Visualiza a agenda e conclui os atendimentos |

## Estrutura do projeto

- `backend/` — API REST em Java com Spring Boot (Spring Security + JWT, JPA/Hibernate e MySQL).
- `frontend/` — interface web em React com TypeScript e Vite (porta 5173 em desenvolvimento).

## Tecnologias

- **Backend:** Java, Spring Boot, Spring Security + JWT, JPA/Hibernate, MySQL
- **Frontend:** React, TypeScript, Vite

## Como rodar

1. Suba o MySQL (XAMPP) na porta **3307**
2. Backend: abra a pasta `backend` no IntelliJ e rode `BackendApplication` (porta 8080)
3. Frontend: na pasta `frontend`, rode `npm install` e `npm run dev` (porta 5173)

Logins de demonstração criados automaticamente:
- `admin@odontoagenda.com` / `123456`
- `recepcao@odontoagenda.com` / `123456`

## Autor

Hudson Lima — estudante de ensino superior em Análise e Desenvolvimento de Sistemas (ADS) na Cruzeiro do Sul Virtual e desenvolvedor Java (SENAI).
