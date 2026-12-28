// Shared, DOM-free question markup. Never infer a missing target from an answer.
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MARKERS = /@@([^@\r\n]+)@@|(_{2,}|＿{2,}|[─—﹏]{2,})|\[(\d{1,2})\]|\{(\d{1,2})\}/g;

export function questionTextIssue(value,{requireTarget=false}={}) {
  const text=String(value ?? '');
  if(text.replace(/@@[^@\r\n]+@@/g,'').includes('@@'))return 'invalid-question-markup';
  if(requireTarget && !/@@[^@\r\n]+@@|_{2,}|＿{2,}|[─—﹏]{2,}|\[\d{1,2}\]|\{\d{1,2}\}/.test(text))return 'missing-question-target';
  return null;
}

export function renderQuestionText(value,{numbers=new Set(),current=null}={}) {
  const text=String(value ?? '');let html='',end=0;
  for(const match of text.matchAll(MARKERS)) {
    html+=escape(text.slice(end,match.index));
    if(match[1]!==undefined)html+='<u class="question-keyword">'+escape(match[1])+'</u>';
    else if(match[2]!==undefined)html+='<span class="question-gap" role="img" aria-label="作答空格">&nbsp;</span>';
    else {
      const n=match[3]||match[4];
      html+=numbers.has(n)?'<strong class="question-gap'+(current!==null&&Number(n)===Number(current)?' passage-blank':'')+'">['+n+']</strong>':escape(match[0]);
    }
    end=match.index+match[0].length;
  }
  return html+escape(text.slice(end));
}

export function maskAnswerText(value,answer) {
  const text=String(value ?? ''),target=String(answer ?? '').trim();
  // Extracted questions already identify their gap; never mask a second location.
  if(!target || /_{2,}|＿{2,}|[─—﹏]{2,}|\[\d{1,2}\]|\{\d{1,2}\}/.test(text))return text;
  const literal=target.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const re=new RegExp("(^|[^\\p{L}\\p{N}_'’-])"+literal+"(?![\\p{L}\\p{N}_'’-])",'iu');
  return text.replace(re,(_match,prefix)=>prefix+'______');
}
