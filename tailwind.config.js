/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // 16-bit 星露谷调色板
        night:    '#1E3A30',   // 页面底色(深林绿)
        night2:   '#162B24',
        parch:    '#F6E7C1',   // 羊皮纸窗口
        parch2:   '#EDD9A8',
        wood:     '#8C5A2B',   // 木框
        wooddark: '#54351A',
        inkpx:    '#3A2417',   // 主文字(深棕)
        inksoft:  '#7A5C40',
        inkfaint: '#A98C66',
        grass:    '#5FA052',
        grassdark:'#3D7A36',
        gold:     '#E8B53A',
        golddark: '#B8862A',
        redpx:    '#D04638',
        bluepx:   '#4A90D9',
        mintpx:   '#4FAE8C',
        // 四怪专色(沿用)
        protein:  '#FF6F91',
        carb:     '#FFB84D',
        fat:      '#F4845F',
        kcal:     '#9B5DE5',
        salt:     '#6FC3DF',
      },
      fontFamily: {
        px: ['"Fusion Pixel 12px Proportional SC"', '"Noto Sans SC"', 'monospace'],
      },
    },
  },
  plugins: [],
};
