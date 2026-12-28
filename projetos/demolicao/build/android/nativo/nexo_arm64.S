// Nexo · rotinas em assembly ARM64 (NEON) do núcleo nativo.
    .arch armv8-a
    .text
// void nexo_copia(void* destino, const void* origem, size_t bytes): cópia de 64 em 64 bytes com pré-busca, para entregar arquivos do cache ao WebView
    .global nexo_copia
    .type nexo_copia, %function
    .p2align 4
nexo_copia:
    subs    x2, x2, #64
    b.lo    2f
1:  prfm    pldl1strm, [x1, #512]
    ldp     q0, q1, [x1], #32
    ldp     q2, q3, [x1], #32
    stp     q0, q1, [x0], #32
    stp     q2, q3, [x0], #32
    subs    x2, x2, #64
    b.hs    1b
2:  adds    x2, x2, #64
    b.eq    4f
3:  ldrb    w3, [x1], #1
    strb    w3, [x0], #1
    subs    x2, x2, #1
    b.ne    3b
4:  ret
    .size nexo_copia, .-nexo_copia
// uint64_t nexo_toca(const void* p, size_t bytes, size_t pagina): lê 1 palavra por página → tudo residente na RAM (sem falta de página no meio do jogo)
    .global nexo_toca
    .type nexo_toca, %function
    .p2align 4
nexo_toca:
    mov     x3, #0
    add     x1, x0, x1
1:  cmp     x0, x1
    b.hs    2f
    ldr     w4, [x0]
    add     x3, x3, x4
    add     x0, x0, x2
    b       1b
2:  mov     x0, x3
    ret
    .size nexo_toca, .-nexo_toca
// uint64_t nexo_ciclos(void): contador de tempo do processador (sem chamada de sistema)
    .global nexo_ciclos
    .type nexo_ciclos, %function
nexo_ciclos:
    isb
    mrs     x0, cntvct_el0
    ret
    .size nexo_ciclos, .-nexo_ciclos
    .section .note.GNU-stack,"",%progbits
