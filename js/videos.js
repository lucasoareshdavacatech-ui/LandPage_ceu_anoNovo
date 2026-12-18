/* ===== VÍDEOS DAS ATIVIDADES =====
   Para colocar um vídeo em uma atividade, escreva o link entre as aspas dela.
   O arquivo fica separado de propósito para facilitar a manutenção dos vídeos.

   Formatos aceitos:
   1) Link do YouTube (qualquer um dos formatos):
        "https://www.youtube.com/watch?v=XXXXXXXXXXX"
        "https://youtu.be/XXXXXXXXXXX"
   2) Arquivo próprio, enviado junto com o site (recomendado: MP4 com H.264):
        "assets/videos/futsal.mp4"
   3) Arquivo próprio com imagem de capa (a capa aparece antes de dar play):
        { url: "assets/videos/futsal.mp4", poster: "assets/videos/futsal-capa.jpg" }

   Deixe "" (vazio) para continuar exibindo "Vídeo em breve".
   A chave (esquerda) é o id da atividade: não mude os nomes. */
window.VIDEOS_DATA = {
  /* ---------- CULTURA ---------- */
  desenho: "imgAtividades/pintura.mp4",
  libras: "imgAtividades/libras.mp4",

  /* ---------- ESPORTES ---------- */
  volei: "",
  basquete: "imgAtividades/basquete.mp4",
  musculacao: "imgAtividades/academia.mp4",

  /* ---------- CURSOS ---------- */
  avancatech: "",
  violao: "imgAtividades/violao.mp4",
  violino: "imgAtividades/violino.mp4",
  croche: "imgAtividades/costura.mp4",
  audiovisual: ""
};
