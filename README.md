# OdontoAgenda 🦷

Sistema de gestão para clínicas odontológicas: agenda de atendimentos, pacientes, dentistas, procedimentos, colaboradores e faturamento, com controle de acesso por perfil.

## Perfis de acesso

| Perfil | Permissões |
|---|---|
| **Administrador** | Acesso total, incluindo colaboradores e faturamento |
| **Recepcionista** | Agenda atendimentos, confirma, remarca, cancela e cadastra pacientes |
| **Dentista** | Visualiza a agenda e conclui os atendimentos |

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

Hudson Lima — estudante de Análise e Desenvolvimento de Sistemas e desenvolvedor Java (SENAI).
