import cars from './cars.json'
import { photo, swatches } from './showroom.js'

const phone = import.meta.env.VITE_SALES_PHONE || '1900 23 23 89'
const email = import.meta.env.VITE_SALES_EMAIL || 'support.vn@vinfastauto.com'
const money = (amount) => amount.toLocaleString('vi-VN') + ' ₫'
const title = (text) => `<h2 id="panel-title">${text}</h2>`
const thumb = (car) => `<img src="./cars/${car.id}-thumb.webp" alt="">`
const note = (car) => {
  const estimated = ['vf5-premium', 'vf5-green'].includes(car.id)
  return `Thông số ${car.variants[0].label}. Quãng đường ${estimated ? 'dự kiến ' : ''}theo ${car.id === 'vf9' ? 'WLTP' : 'NEDC'}, tùy điều kiện sử dụng.${car.id === 'wild' ? ' Bản REEV có thêm máy phát chạy xăng.' : ''}`
}

export function comparison(a, b) {
  const rows = [
    ['Giá từ', (c) => money(c.variants[0].price)],
    ['Số chỗ', (c) => c.seats],
    ['Mỗi lần sạc', (c) => c.range.toLocaleString('vi-VN') + ' km'],
    ['Chuẩn đo', (c) => (c.id === 'vf9' ? 'WLTP' : 'NEDC')],
    ['Công suất', (c) => c.power + ' kW'],
    ['Pin', (c) => c.battery.toLocaleString('vi-VN') + ' kWh'],
    ['Phối màu', (c) => c.colors.length || 'Liên hệ'],
  ]
  return `<div class="pair">${[a, b].map((c) => `<button data-id="${c.id}">${thumb(c)}Xem ${c.name}</button>`).join('')}</div>
    <table><caption class="sr">Thông số hai xe</caption><thead><tr><td></td><th>${a.name}</th><th>${b.name}</th></tr></thead><tbody>
    ${rows.map(([key, value]) => `<tr><th>${key}</th><td>${value(a)}</td><td>${value(b)}</td></tr>`).join('')}
    </tbody></table><p class="note">Dữ liệu phiên bản khởi điểm. Quãng đường thực tế tùy điều kiện sử dụng.${[a, b].some((c) => c.id === 'vf9') ? ' Hai chuẩn WLTP và NEDC có điều kiện thử khác nhau.' : ''}${[a, b].some((c) => ['vf5-premium', 'vf5-green'].includes(c.id)) ? ' Quãng đường của VF 5 Premium và VF 5 Green là dự kiến.' : ''}</p>`
}

export const panels = {
  menu: () =>
    title('VinFast') +
    `<nav>
    <a href="#tong-quan">Tổng quan</a><button data-action="models">Mẫu xe</button>
    <a href="#cong-nghe">Công nghệ</a><button data-action="compare">So sánh xe</button>
    <a href="#hoi-dap">Hỏi đáp</a></nav>`,
  models: (car) =>
    title('Bộ sưu tập xe') +
    `<div class="grid">${cars
      .map(
        (c) =>
          `<button data-id="${c.id}" aria-pressed="${car === c}">${thumb(c)}${c.name}<small>${c.colors.length ? c.colors.length + ' phối màu' : 'Liên hệ chọn màu'}</small></button>`,
      )
      .join('')}</div>`,
  expand: (car, color) =>
    title(car.name) +
    `<div class="zoom-vehicle"></div><div class="zoom-colors">${swatches(car, color)}</div><p class="zoom-name">${car.colors[color] || 'Màu minh họa'}</p>`,
  compare: (car) =>
    title('So sánh xe') +
    `<div class="pair">${[car, car.id === 'vf8' ? cars[4] : cars[5]]
      .map(
        (c, i) =>
          `<select aria-label="Mẫu xe ${i + 1}">${cars.map((m) => `<option value="${m.id}" ${m === c ? 'selected' : ''}>${m.name}</option>`).join('')}</select>`,
      )
      .join('')}</div><div id="results"></div>`,
  details: (car, color) =>
    title('VinFast ' + car.name) +
    `
    <img class="interior" src="${car.interior ? './cars/' + car.id + '-inside.webp' : photo(car, color)}" alt="${car.interior ? 'Nội thất' : 'Ngoại thất'} ${car.name}">
    <dl class="info">
      <div><dt>Phân khúc</dt><dd>${car.type} · ${car.seats} chỗ</dd></div>
      <div><dt>Mỗi lần sạc</dt><dd>${car.range.toLocaleString('vi-VN')} km</dd></div>
      <div><dt>Pin khả dụng</dt><dd>${car.battery.toLocaleString('vi-VN')} kWh</dd></div>
      <div><dt>Công suất tối đa</dt><dd>${car.power} kW</dd></div>
    </dl><p class="note">${note(car)}</p>
    <div class="actions"><button class="btn primary" data-action="quote">Nhận báo giá</button>
    <a href="${car.url}" target="_blank" rel="noopener">Trang VinFast <i data-lucide="arrow-up-right"></i></a></div>`,
  quote: (car, color) => {
    const selected = car.colors[color]
    const request =
      'Tôi muốn nhận báo giá lăn bánh và ưu đãi cho VinFast ' +
      car.name +
      (selected ? ' màu ' + selected : '') +
      '. Vui lòng tư vấn giúp tôi về các phiên bản và thời gian giao xe. Cảm ơn!'
    const link =
      'mailto:' +
      email +
      '?subject=' +
      encodeURIComponent('Yêu cầu báo giá VinFast ' + car.name) +
      '&body=' +
      encodeURIComponent(request)
    return (
      title('Báo giá ' + car.name) +
      `
      <div class="chosen"><img src="${photo(car, color)}" alt=""><p>${selected || 'Liên hệ chọn màu'}</p></div>
      <dl class="info">${car.variants.map((v) => `<div><dt>${v.label}</dt><dd>${money(v.price)}</dd></div>`).join('')}</dl>
      <p class="note">Giá bán tham khảo, chưa bao gồm chi phí lăn bánh và phụ phí màu sơn (nếu có). Gọi hoặc gửi email để nhận báo giá theo nơi đăng ký.</p>
      <div class="actions"><a class="btn primary" href="tel:${phone.replace(/[^+0-9]/g, '')}"><i data-lucide="phone"></i>${phone}</a>
      <a class="btn secondary" href="${link}"><i data-lucide="mail"></i>Soạn email</a></div>
      <small>${email}</small>
      <button class="copy-link" data-action="share"><i data-lucide="copy"></i>Sao chép liên kết cấu hình</button>`
    )
  },
}
