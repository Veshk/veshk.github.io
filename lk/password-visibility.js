document.querySelectorAll('[data-password-toggle]').forEach(button=>{
  button.addEventListener('click',()=>{
    const input=document.getElementById(button.dataset.target);
    if(!input)return;
    const visible=input.type==='password';
    input.type=visible?'text':'password';
    button.setAttribute('aria-pressed',String(visible));
    button.setAttribute('aria-label',(visible?'Скрыть ':'Показать ')+button.dataset.label);
    button.querySelector('[data-eye-slash]')?.toggleAttribute('hidden',!visible);
  });
});
