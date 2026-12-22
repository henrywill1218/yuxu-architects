'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const header = $('#header');
const menu = $('.menu');
const anchors = $$('#nav a');
const sections = anchors.map(link => $(link.hash));
const cards = $$('.card');
const photos = $$('.background img');
const detail = $('#project');
const brief = $('#brief');
const form = $('#brief-form');
let slide = 0;
let current = 0;
let english = false;

function toggleMenu(open) {
  header.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => toggleMenu(!header.classList.contains('expanded')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('expanded')) {
    toggleMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) toggleMenu(false);
});
function setHeader() {
  header.classList.toggle('scrolled', window.scrollY > 56);
  let active = sections.filter(section => section.getBoundingClientRect().top <= 120).pop();
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) active = $('#contact');
  anchors.forEach(link => {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', setHeader, {passive:true});
window.addEventListener('resize', () => { toggleMenu(false); setHeader(); });
setHeader();

function showSlide(index) {
  slide = (index + cards.length) % cards.length;
  photos.forEach((image,i) => image.classList.toggle('shown', i === slide));
  $('#count').textContent = String(slide + 1).padStart(2,'0');
  $('.progress i').style.transform = 'translateX(' + slide * 100 + '%)';
  $('#cap-name').textContent = cards[slide].querySelector('strong').textContent;
  $('#cap-place').textContent = cards[slide].querySelector('.place').textContent;
}
$('.prev').addEventListener('click', () => showSlide(slide - 1));
$('.next').addEventListener('click', () => showSlide(slide + 1));
$('#home').addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showSlide(slide - 1);
  if (event.key === 'ArrowRight') showSlide(slide + 1);
});
let touch;
$('#home').addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
$('#home').addEventListener('touchend', event => {
  if (!touch) return;
  const end = event.changedTouches[0];
  const diff = end.clientX - touch.clientX;
  if (Math.abs(diff) > 54 && Math.abs(diff) > 1.6 * Math.abs(end.clientY - touch.clientY)) {
    showSlide(slide + (diff < 0 ? 1 : -1));
  }
  touch = null;
}, {passive:true});

function project(index) {
  current = index % cards.length;
  const card = cards[current];
  const photo = card.querySelector('img');
  $('#detail-photo').src = photo.src;
  $('#detail-photo').alt = photo.alt;
  $('#title').textContent = card.querySelector('strong').textContent;
  $('#detail-meta').textContent = card.querySelector('.place').textContent + '  /  ' + card.querySelector('.type').textContent;
  $('#description').textContent = card.querySelector('.story').textContent;
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
  detail.querySelector('.close').focus({preventScroll:true});
}
cards.forEach((card,index) => card.addEventListener('click', () => project(index)));
$('.caption').addEventListener('click', () => project(slide));
$('#another').addEventListener('click', () => project(current + 1));
detail.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') project(current + cards.length - 1);
  if (event.key === 'ArrowRight') project(current + 1);
});
$$('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});

function editBrief() {
  form.hidden = false;
  $('#result').hidden = true;
  $('#copy-status').textContent = '';
  brief.scrollTop = 0;
}
$('#make-brief').addEventListener('click', () => {
  editBrief();
  brief.showModal();
});
$('#edit').addEventListener('click', editBrief);
form.addEventListener('submit', event => {
  event.preventDefault();
  const words = english ? ['Project brief','Type','Location','Floor area','Priorities','To be confirmed'] : ['项目简报','项目类型','项目地点','预计面积','重点需求','待定'];
  const area = $('#size').value;
  const lines = [$('#kind').selectedOptions[0].textContent, $('#city').value.trim(), area && area + ' m²', $('#notes').value.trim()];
  $('#output').value = words[0] + '\n\n' + lines.map((value,index) => words[index+1] + (english ? ' — ' : '　') + (value || words[5])).join('\n');
  form.hidden = true;
  $('#result').hidden = false;
  brief.scrollTop = 0;
  $('#copy').focus();
});
$('#copy').addEventListener('click', async () => {
  const output = $('#output');
  try {
    await navigator.clipboard.writeText(output.value);
    $('#copy-status').textContent = english ? 'Brief copied.' : '简报已复制。';
  } catch {
    output.focus();
    output.select();
    $('#copy-status').textContent = english ? 'Text selected. Copy it from the text box.' : '已选中全文，请使用系统复制功能。';
  }
});
const originalTitle = document.title;
const translated = [['data-en','textContent'],['data-label','aria-label'],['data-alt','alt'],['data-placeholder','placeholder']].flatMap(([attr,key]) =>
  $$('[' + attr + ']').map(el => {
    const zh = key === 'textContent' ? el.textContent : el.getAttribute(key);
    const en = el.getAttribute(attr);
    return () => {
      const value = english ? en : zh;
      if (key === 'textContent') el.textContent = value;
      else el.setAttribute(key, value);
    };
  })
);
function changeLanguage(en) {
  english = en;
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.title = english ? 'YUXU Architects · Concept website' : originalTitle;
  translated.forEach(update => update());
  showSlide(slide);
  setHeader();
}
$('#language').addEventListener('click', () => {
  changeLanguage(!english);
  try {
    const url = new URL(location.href);
    if (english) url.searchParams.set('lang','en');
    else url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  } catch { /* Language changes also work in a local file. */ }
});
if (new URLSearchParams(location.search).get('lang') === 'en') changeLanguage(true);
