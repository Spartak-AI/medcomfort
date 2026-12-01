// Переход «студия → отделение»: камера отъезжает в тёмное отделение, потом включается свет.
window.SITE = {
  nome: "Medcomfort",
  versoes: {
    a: {
      total: 270,
      desktop: "assets/frames_a/desktop/f_{n}.webp",
      mobile: "assets/frames_a/mobile/f_{n}.webp",
      momentos: [[0, 0.15], [0.22, 0.40], [0.48, 0.60], [0.87, 1]],
      troca: [0.581, 0.758],
    },
  },
};
