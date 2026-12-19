(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});
  const calc = Savry.calc;

  let chartInstance = null;

  function prefersReducedMotion() {
    return (
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function destroyChart() {
    if (chartInstance) {
      try {
        chartInstance.destroy();
      } catch (_err) {
        // Ignore cleanup errors
      }
      chartInstance = null;
    }
  }

  /**
   * Renders the spending-by-category doughnut chart and adjacent legend list.
   * Falls back to a plain text list if Chart.js is missing or throws.
   */
  function renderCategoryChart(elements, shares) {
    const {
      canvas,
      canvasWrap,
      emptyState,
      legendList,
      fallbackNotice
    } = elements;

    legendList.textContent = '';
    fallbackNotice.hidden = true;

    if (!shares || shares.length === 0) {
      destroyChart();
      canvasWrap.hidden = true;
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    // Always render accessible category breakdown list
    shares.forEach(function (item) {
      const li = document.createElement('li');
      li.className = 'chart-legend-item';

      const left = document.createElement('span');
      left.className = 'chart-legend-left';

      const swatch = document.createElement('span');
      swatch.className = 'chart-swatch';
      swatch.style.backgroundColor = item.color;
      swatch.setAttribute('aria-hidden', 'true');

      const name = document.createElement('span');
      name.className = 'chart-cat-name';
      name.textContent = item.category;

      left.appendChild(swatch);
      left.appendChild(name);

      const right = document.createElement('span');
      right.className = 'chart-legend-right';
      right.textContent =
        calc.formatINR(item.amountPaise) + ' (' + item.percentage + '%)';

      li.appendChild(left);
      li.appendChild(right);
      legendList.appendChild(li);
    });

    // Attempt Chart.js rendering
    try {
      if (typeof global.Chart !== 'function') {
        throw new Error('Chart.js unavailable');
      }

      destroyChart();
      canvasWrap.hidden = false;

      const reduced = prefersReducedMotion();
      const ctx = canvas.getContext('2d');
      chartInstance = new global.Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: shares.map(function (s) { return s.category; }),
          datasets: [
            {
              data: shares.map(function (s) { return s.amountPaise / 100; }),
              backgroundColor: shares.map(function (s) { return s.color; }),
              borderColor: '#FFFFFF',
              borderWidth: 2,
              hoverOffset: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          cutout: '62%',
          animation: reduced
            ? false
            : {
                duration: 550,
                easing: 'easeOutQuart',
                animateRotate: true,
                animateScale: true
              },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const idx = context.dataIndex;
                  const share = shares[idx];
                  if (!share) return '';
                  return (
                    share.category +
                    ': ' +
                    calc.formatINR(share.amountPaise) +
                    ' (' +
                    share.percentage +
                    '%)'
                  );
                }
              }
            }
          }
        }
      });
    } catch (_err) {
      destroyChart();
      canvasWrap.hidden = true;
      fallbackNotice.hidden = false;
    }
  }

  Savry.charts = {
    renderCategoryChart,
    destroyChart
  };
})(window);
