/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // 卡比风梦幻粉彩
        sky:      '#EAF4FF',
        skydeep:  '#CFE6FF',
        cream:    '#FFF7F0',
        card:     '#FFFDFB',
        ink:      '#4A3B47',
        inksoft:  '#7A6878',
        inkfaint: '#A998A7',
        line:     '#F3E3E6',
        linesoft: '#F8EEF1',
        // 主题色
        pink:     '#FF8FB1',
        pinkdeep: '#E96B93',
        mint:     '#7FD8BE',
        mintdeep: '#3FAE8C',
        sun:      '#FFC75F',
        sundeep:  '#E8A23C',
        berry:    '#A78BFA',
        berrydeep:'#8B5CF6',
        // 四怪专色
        protein:  '#FF6F91',
        carb:     '#FFB84D',
        fat:      '#F4845F',
        kcal:     '#9B5DE5',
        salt:     '#6FC3DF',
      },
      fontFamily: {
        display: ['"Baloo 2"', '"ZCOOL KuaiLe"', '"Noto Sans SC"', 'cursive'],
        sans:    ['"Nunito"', '"Noto Sans SC"', 'sans-serif'],
        mono:    ['"Spline Sans Mono"', 'monospace'],
        cjk:     ['"Noto Sans SC"', 'sans-serif'],
      },
      boxShadow: {
        puff:   '0 4px 20px -4px rgba(233, 107, 147, 0.22)',
        pufflg: '0 16px 48px -12px rgba(233, 107, 147, 0.32)',
        soft:   '0 2px 16px -6px rgba(74, 59, 71, 0.14)',
      },
      borderRadius: {
        blob: '2rem',
      },
    },
  },
  plugins: [],
};
