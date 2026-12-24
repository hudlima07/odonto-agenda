package com.odontoagenda.backend.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErroResposta> tratarNaoEncontrado(
            RecursoNaoEncontradoException ex,
            HttpServletRequest request
    ) {
        return construirResposta(HttpStatus.NOT_FOUND, ex.getMessage(), request, null);
    }

    @ExceptionHandler(ConflitoException.class)
    public ResponseEntity<ErroResposta> tratarConflito(
            ConflitoException ex,
            HttpServletRequest request
    ) {
        return construirResposta(HttpStatus.CONFLICT, ex.getMessage(), request, null);
    }

    @ExceptionHandler(RegraNegocioException.class)
    public ResponseEntity<ErroResposta> tratarRegraNegocio(
            RegraNegocioException ex,
            HttpServletRequest request
    ) {
        return construirResposta(ex.getStatus(), ex.getMessage(), request, null);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErroResposta> tratarCredenciaisInvalidas(
            BadCredentialsException ex,
            HttpServletRequest request
    ) {
        return construirResposta(
                HttpStatus.UNAUTHORIZED,
                "E-mail ou senha inválidos.",
                request,
                null
        );
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ErroResposta> tratarUsuarioInativo(
            DisabledException ex,
            HttpServletRequest request
    ) {
        return construirResposta(
                HttpStatus.FORBIDDEN,
                "Usuário inativo. Contate o administrador.",
                request,
                null
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResposta> tratarValidacaoCampos(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        Map<String, String> errosCampos = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(erro -> errosCampos.put(erro.getField(), erro.getDefaultMessage()));

        return construirResposta(
                HttpStatus.BAD_REQUEST,
                "Erro de validação nos dados enviados.",
                request,
                errosCampos
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResposta> tratarErroGenerico(
            Exception ex,
            HttpServletRequest request
    ) {
        ex.printStackTrace();
        return construirResposta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Erro interno inesperado no servidor.",
                request,
                null
        );
    }

    private ResponseEntity<ErroResposta> construirResposta(
            HttpStatus status,
            String mensagem,
            HttpServletRequest request,
            Map<String, String> campos
    ) {
        ErroResposta resposta = new ErroResposta(
                LocalDateTime.now(),
                status.value(),
                status.getReasonPhrase(),
                mensagem,
                request.getRequestURI(),
                campos
        );
        return ResponseEntity.status(status).body(resposta);
    }
}