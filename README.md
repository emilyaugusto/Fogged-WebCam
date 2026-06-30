# 🌫️ Fogged WebCam

Uma experiência interativa que transforma a sua webcam em um vidro embaçado. Criado com foco em fluidez, física de partículas sutil e um design de interface (UI/UX) minimalista em *Glassmorphism*.

✨ **[Acesse a aplicação ao vivo aqui](https://emilyaugusto.github.io/Fogged-WebCam/)**

---

## 🎮 Como interagir

O projeto utiliza inteligência artificial rodando direto no seu navegador para rastrear seus gestos em tempo real, sem enviar nenhuma imagem para servidores externos.

*   💨 **Sopro:** Faça um "O" com a boca para embaçar o vidro.
*   👆 **Desenhar:** Estique o dedo indicador para escrever ou desenhar na tela.
*   ✊ **Pausar:** Dobre o dedo para interromper o traço.
*   🖐️ **Limpar Tudo:** Abra a mão completamente por meio segundo para limpar o vidro.
*   📸 **Foto:** Faça um "L" com as DUAS mãos para iniciar o cronômetro de 3 segundos e salvar a sua arte.

---

## 🛠️ Tecnologias Utilizadas

*   **JavaScript (Vanilla):** Lógica principal, algoritmos de *Lerp* (Interpolação Linear) para suavização de movimento e gerenciamento de estado a 60fps.
*   **HTML5 Canvas:** Manipulação de pixels, simulação de texturas dinâmicas (ruído) e "borracha" via *Composite Operations*.
*   **CSS3:** Animações nativas e efeitos de desfoque (*backdrop-filter*).
*   **Google MediaPipe:** 
    *   `FaceMesh`: Para detectar a geometria dos lábios e medir a intensidade do sopro.
    *   `Hands`: Para rastreamento 3D das articulações da mão.

---

## 🚀 Como rodar localmente

Se desejar testar ou modificar o código na sua máquina:

1. Clone o repositório:
```bash
git clone [https://github.com/emilyaugustop/Fogged-WebCam.git](https://github.com/emilyaugustop/Fogged-WebCam.git)
