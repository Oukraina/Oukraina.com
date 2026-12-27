/* Святкова прикраса для .Oukraina: Дідух-сузір'я, іній на мережці та зимове сяйво */

(function initOukrainaFestive() {
  const style = document.createElement('style');
  style.textContent = `
    /* 1. Мерехтіння зірок-сніжинок у нічному небі */
    @keyframes oukraina-twinkle {
      0%, 100% { opacity: 0.25; transform: scale(0.9) rotate(0deg); }
      50% { opacity: 0.95; transform: scale(1.15) rotate(18deg); }
    }

    /* 2. Плавне золотисто-блакитне сяйво для логотипа .O */
    @keyframes oukraina-halo {
      0%, 100% {
        text-shadow: 0 0 8px rgba(186, 230, 253, 0.45), 0 0 18px rgba(96, 148, 236, 0.3);
      }
      50% {
        text-shadow: 0 0 12px rgba(253, 224, 71, 0.65), 0 0 26px rgba(56, 189, 248, 0.5);
      }
    }

    .oukraina-festive-sky {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 9998;
      overflow: hidden;
    }

    .oukraina-star-flake {
      position: absolute;
      color: #BAE6FD;
      font-family: monospace;
      user-select: none;
      animation: oukraina-twinkle var(--dur, 4s) ease-in-out infinite;
      animation-delay: var(--delay, 0s);
    }

    .oukraina-star-flake.gold {
      color: #FDE047;
    }

    /* Делікатна прикраса для заголовка або елементів інтерфейсу */
    .oukraina-festive-glow {
      animation: oukraina-halo 5s ease-in-out infinite;
    }

    /* Міні-сузір'я Дідуха у кутку нижче панелі навігації */
    .oukraina-didukh-constellation {
      position: fixed;
      top: 66px;
      right: 22px;
      width: 58px;
      height: 72px;
      pointer-events: none;
      z-index: 9999;
      opacity: 0.85;
    }
  `;
  document.head.appendChild(style);

  // Контейнер для зірок-сніжинок (як у Threads, але з геометрією примітивів)
  const sky = document.createElement('div');
  sky.className = 'oukraina-festive-sky';

  const glyphs = ['*', '·', '✦', '∗', '∘'];
  const count = 36;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    const isGold = i % 7 === 0; // кожна сьома зірка — тепле різдвяне золото
    el.className = 'oukraina-star-flake' + (isGold ? ' gold' : '');
    el.textContent = glyphs[i % glyphs.length];

    const top = Math.random() * 100;
    const left = Math.random() * 100;
    const size = 9 + Math.floor(Math.random() * 8);
    const dur = (3 + Math.random() * 4).toFixed(2) + 's';
    const delay = (Math.random() * 5).toFixed(2) + 's';

    el.style.top = `${top}vh`;
    el.style.left = `${left}vw`;
    el.style.fontSize = `${size}px`;
    el.style.setProperty('--dur', dur);
    el.style.setProperty('--delay', delay);

    sky.appendChild(el);
  }
  document.body.appendChild(sky);

  // Сузір'я "Дідух" із кіл та ліній (відсилка до геометричних примітивів .Oukraina)
  const didukh = document.createElement('div');
  didukh.className = 'oukraina-didukh-constellation';
  didukh.innerHTML = `
    <svg viewBox="0 0 80 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Мережка-зв'язки -->
      <path d="M40 88 L40 16 M40 58 L22 36 M40 58 L58 36 M40 42 L26 22 M40 42 L54 22 M28 88 L40 72 L52 88"
            stroke="#6094EC" stroke-width="0.9" stroke-opacity="0.55" stroke-dasharray="2 2"/>
      <!-- Зірка-верхівка (.O) -->
      <circle cx="40" cy="14" r="4.5" stroke="#FDE047" stroke-width="1.2"/>
      <circle cx="40" cy="14" r="1.3" fill="#FDE047"/>
      <!-- Колосочки-вузли -->
      <circle cx="22" cy="36" r="2.2" fill="#BAE6FD"/>
      <circle cx="58" cy="36" r="2.2" fill="#BAE6FD"/>
      <circle cx="26" cy="22" r="1.8" fill="#38BDF8"/>
      <circle cx="54" cy="22" r="1.8" fill="#38BDF8"/>
      <circle cx="40" cy="42" r="2" fill="#FDE047"/>
      <circle cx="40" cy="58" r="2" fill="#BAE6FD"/>
    </svg>
  `;
  document.body.appendChild(didukh);

  // Додаємо м'яке сяйво до головного заголовка h1, якщо він є на сторінці
  const h1 = document.querySelector('h1');
  if (h1) {
    h1.classList.add('oukraina-festive-glow');
  }
})();
