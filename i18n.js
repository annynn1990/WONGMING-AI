(function(){
'use strict';
var LANG={'zh-Hant':'繁體中文','zh-Hans':'简体中文','en':'English','ja':'日本語','ko':'한국어'};
var VOICE={'zh-Hant':'zh-TW-HsiaoChenNeural','zh-Hans':'zh-CN-XiaoxiaoNeural','en':'en-US-AriaNeural','ja':'ja-JP-NanamiNeural','ko':'ko-KR-SunHiNeural'};
var UI={
'zh-Hant':{languageName:'繁體中文',label:'💬 你可以問我：',question:'我有疑問',tour:'能帶我瀏覽帝國嗎',voice:'語音聽不見',mic:'麥克風怎麼用？',what:'我可以換人嗎？',translate:'🌐 選擇頁面語言：',chatTitle:'聊天紀錄',sessionNote:'只保留在這次開啟期間',clear:'清除',closeChat:'關閉聊天紀錄',openChat:'開啟聊天紀錄',empty:'目前還沒有對話紀錄。開始聊天後，內容會顯示在這裡。',placeholder:'打字問我也可以…',inputAria:'輸入文字問題',sendAria:'送出文字問題',micAria:'開始語音對話',mute:'靜音',unmute:'取消靜音',closeAssistant:'收起助理',toolbar:'虛擬人控制列',selectLanguage:'選擇語言',chatUser:'您',chatAssistant:'虛擬導覽員',listening:'聆聽中',sourceKnowledge:'知識庫',sourceGemini:'Gemini AI',sourceOllama:'本機 Ollama 備援',sourceWebLLM:'本機 WebLLM 備援',sourceSystem:'系統提示'},
'zh-Hans':{languageName:'简体中文',label:'💬 你可以问我：',question:'我有疑问',tour:'能带我浏览帝国吗',voice:'听不见语音',mic:'麦克风怎么用？',what:'我可以换人吗？',translate:'🌐 选择页面语言：',chatTitle:'聊天记录',sessionNote:'仅保留在本次打开期间',clear:'清除',closeChat:'关闭聊天记录',openChat:'打开聊天记录',empty:'目前还没有对话记录。开始聊天后，内容会显示在这里。',placeholder:'也可以打字问我…',inputAria:'输入文字问题',sendAria:'发送文字问题',micAria:'开始语音对话',mute:'静音',unmute:'取消静音',closeAssistant:'收起助手',toolbar:'虚拟人控制栏',selectLanguage:'选择语言',chatUser:'您',chatAssistant:'虚拟导览员',listening:'聆听中',sourceKnowledge:'知识库',sourceGemini:'Gemini AI',sourceOllama:'本机 Ollama 备用',sourceWebLLM:'本机 WebLLM 备用',sourceSystem:'系统提示'},
'en':{languageName:'English',label:'💬 You can ask me:',question:'I have a question',tour:'Can you show me around the Empire?',voice:'I cannot hear the voice',mic:'How do I use the microphone?',what:'Can I change character?',translate:'🌐 Choose page language:',chatTitle:'Chat history',sessionNote:'Kept only during this open session',clear:'Clear',closeChat:'Close chat history',openChat:'Open chat history',empty:'No messages yet. Your conversation will appear here.',placeholder:'Type a message…',inputAria:'Type your question',sendAria:'Send message',micAria:'Start voice conversation',mute:'Mute',unmute:'Unmute',closeAssistant:'Close assistant',toolbar:'Avatar controls',selectLanguage:'Choose language',chatUser:'You',chatAssistant:'Guide',listening:'Listening',sourceKnowledge:'Knowledge base',sourceGemini:'Gemini AI',sourceOllama:'Local Ollama fallback',sourceWebLLM:'Local WebLLM fallback',sourceSystem:'System message'},
'ja':{languageName:'日本語',label:'💬 こんなことを聞けます：',question:'質問があります',tour:'帝国を案内してくれますか？',voice:'音声が聞こえません',mic:'マイクはどう使いますか？',what:'キャラクターを変えてもいい？',translate:'🌐 ページの言語を選択：',chatTitle:'チャット履歴',sessionNote:'この画面を開いている間だけ保存されます',clear:'消去',closeChat:'チャット履歴を閉じる',openChat:'チャット履歴を開く',empty:'まだ会話はありません。会話を始めると、ここに表示されます。',placeholder:'メッセージを入力…',inputAria:'質問を入力',sendAria:'メッセージを送信',micAria:'音声会話を開始',mute:'ミュート',unmute:'ミュートを解除',closeAssistant:'アシスタントを閉じる',toolbar:'アバター操作',selectLanguage:'言語を選択',chatUser:'あなた',chatAssistant:'ガイド',listening:'聞き取り中',sourceKnowledge:'ナレッジベース',sourceGemini:'Gemini AI',sourceOllama:'ローカル Ollama 予備',sourceWebLLM:'ローカル WebLLM 予備',sourceSystem:'システムメッセージ'},
'ko':{languageName:'한국어',label:'💬 이렇게 물어보세요:',question:'질문이 있어요',tour:'제국을 안내해 줄 수 있나요?',voice:'음성이 들리지 않아요',mic:'마이크는 어떻게 사용하나요?',what:'캐릭터를 바꿔도 돼요?',translate:'🌐 페이지 언어 선택:',chatTitle:'대화 기록',sessionNote:'현재 열린 세션에서만 보관됩니다',clear:'지우기',closeChat:'대화 기록 닫기',openChat:'대화 기록 열기',empty:'아직 대화 기록이 없습니다. 대화를 시작하면 여기에 표시됩니다.',placeholder:'메시지를 입력하세요…',inputAria:'질문 입력',sendAria:'메시지 보내기',micAria:'음성 대화 시작',mute:'음소거',unmute:'음소거 해제',closeAssistant:'도우미 닫기',toolbar:'아바타 컨트롤',selectLanguage:'언어 선택',chatUser:'나',chatAssistant:'안내 도우미',listening:'듣는 중',sourceKnowledge:'지식 베이스',sourceGemini:'Gemini AI',sourceOllama:'로컬 Ollama 대체',sourceWebLLM:'로컬 WebLLM 대체',sourceSystem:'시스템 안내'}
};
var PARENT_ORIGIN='*';try{PARENT_ORIGIN=new URL(document.referrer).origin||'*';}catch(e){}
var state={language:'zh-Hant',country:'',ready:false,languageMenuOpen:false,savedSuggestions:''};
function mapCountry(country){country=String(country||'').toUpperCase();if(country==='TW'||country==='HK'||country==='MO')return'zh-Hant';if(country==='CN'||country==='SG')return'zh-Hans';if(country==='JP')return'ja';if(country==='KR')return'ko';if(country)return'en';return'';}
async function detect(){try{var saved=sessionStorage.getItem('wm_guide_language')||'';if(LANG[saved]){state.language=saved;return;}}catch(e){}var l=(navigator.language||'').toLowerCase();state.language=l.indexOf('zh-tw')===0||l.indexOf('zh-hk')===0||l.indexOf('zh-mo')===0||l.indexOf('zh-hant')===0?'zh-Hant':l.indexOf('zh')===0?'zh-Hans':l.indexOf('ja')===0?'ja':l.indexOf('ko')===0?'ko':'en';}
var TRANSLATE_ENDPOINT='https://wongming-ai.vercel.app/api/translate';
var translationCache=new Map();
var TRANSLATION_UNAVAILABLE={
 'zh-Hans':'已找到相關內容，但目前無法完成翻譯。請稍後再試，或切換回繁體中文。',
 en:'I found relevant information, but translation is temporarily unavailable. Please try again or switch back to Traditional Chinese.',
 ja:'関連情報が見つかりましたが、現在翻訳できません。しばらくしてから再試行するか、繁体字中国語に戻してください。',
 ko:'관련 정보를 찾았지만 현재 번역을 완료할 수 없습니다. 잠시 후 다시 시도하거나 번체 중국어로 전환해 주세요.'
};
function splitTranslationText(value){
 var chars=Array.from(String(value||'')),parts=[];
 for(var i=0;i<chars.length;i+=850)parts.push(chars.slice(i,i+850).join(''));
 return parts.length?parts:[''];
}
async function translateMany(items,target){
 target=target||state.language;
 var originals=(items||[]).map(function(x){return String(x==null?'':x);});
 if(target==='zh-Hant')return originals;
 var output=originals.slice(),jobs=[],flat=[];
 originals.forEach(function(value,index){
  if(!value.trim())return;
  var key=target+'\u0000'+value;
  if(translationCache.has(key)){output[index]=translationCache.get(key);return;}
  var parts=splitTranslationText(value),job={index:index,key:key,parts:[]};
  parts.forEach(function(part){
   var partIndex=flat.length;
   flat.push(part);
   job.parts.push(partIndex);
  });
  jobs.push(job);
 });
 try{
  for(var offset=0;offset<flat.length;offset+=25){
   var batch=flat.slice(offset,offset+25);
   var response=await fetch(TRANSLATE_ENDPOINT,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    cache:'no-store',
    body:JSON.stringify({target:target,items:batch})
   });
   if(!response.ok)throw new Error('translation API HTTP '+response.status);
   var payload=await response.json();
   if(!payload||!Array.isArray(payload.translations)||payload.translations.length!==batch.length)throw new Error('invalid translation response');
   for(var j=0;j<batch.length;j++)flat[offset+j]=String(payload.translations[j]||batch[j]);
  }
  jobs.forEach(function(job){
   var translated=job.parts.map(function(index){return flat[index];}).join('');
   output[job.index]=translated;
   translationCache.set(job.key,translated);
  });
 }catch(error){
  console.warn('[Wongming i18n] translation failed:',error);
  jobs.forEach(function(job){output[job.index]=TRANSLATION_UNAVAILABLE[target]||TRANSLATION_UNAVAILABLE.en;});
 }
 return output;
}
async function translate(text){
 var result=await translateMany([String(text||'')],state.language);
 return result[0]||'';
}
function ui(){return UI[state.language]||UI['zh-Hant'];}
function formatChatMeta(role,source){var u=ui();var sourceMap={'知識庫':u.sourceKnowledge,'Gemini AI':u.sourceGemini,'本機 Ollama 備援':u.sourceOllama,'本機 WebLLM 備援':u.sourceWebLLM,'系統提示':u.sourceSystem};var name=role==='user'?u.chatUser:u.chatAssistant;var extra=source?(' · '+(sourceMap[source]||source)):'';return name+extra;}
function localizeChat(){
 var u=ui(),el;
 document.documentElement.lang=state.language;
 el=document.getElementById('chat-panel');if(el)el.setAttribute('aria-label',u.chatTitle);
 el=document.getElementById('chat-heading');if(el){if(el.firstChild&&el.firstChild.nodeType===3)el.firstChild.nodeValue=u.chatTitle;var note=document.getElementById('chat-note');if(note)note.textContent=u.sessionNote;}
 el=document.getElementById('btn-clear-chat');if(el){el.textContent=u.clear;el.setAttribute('aria-label',u.clear);el.title=u.clear;}
 el=document.getElementById('btn-close-chat');if(el){el.setAttribute('aria-label',u.closeChat);el.title=u.closeChat;}
 el=document.querySelector('.chat-empty');if(el)el.textContent=u.empty;
 el=document.getElementById('type-input');if(el){el.placeholder=u.placeholder;el.setAttribute('aria-label',u.inputAria);}
 el=document.getElementById('btn-send');if(el){el.setAttribute('aria-label',u.sendAria);el.title=u.sendAria;}
 el=document.getElementById('btn-mic');if(el)el.setAttribute('aria-label',u.micAria);
 el=document.getElementById('btn-mute');if(el){var muted=el.getAttribute('aria-pressed')==='true';el.setAttribute('aria-label',muted?u.unmute:u.mute);el.title=muted?u.unmute:u.mute;}
 el=document.getElementById('btn-close');if(el){el.setAttribute('aria-label',u.closeAssistant);el.title=u.closeAssistant;}
 el=document.getElementById('btn-history');if(el){var opened=el.getAttribute('aria-expanded')==='true';el.setAttribute('aria-label',opened?u.closeChat:u.openChat);el.title=opened?u.closeChat:u.openChat;}
 el=document.getElementById('control-bar');if(el)el.setAttribute('aria-label',u.toolbar);
 el=document.getElementById('btn-llm');if(el){el.setAttribute('aria-label',u.selectLanguage);el.title=u.selectLanguage;}
 var metas=document.querySelectorAll('.chat-message .chat-meta');
 for(var i=0;i<metas.length;i++){var m=metas[i];m.textContent=formatChatMeta(m.getAttribute('data-role')||'assistant',m.getAttribute('data-source')||'');}
}
function localizeSuggestions(){
 var box=document.getElementById('suggestions');var u=ui();
 if(box){var label=box.querySelector('.sg-label:not(.tour-label):not([data-language-label])');if(label)label.textContent=u.label;var values={question:u.question,tour:u.tour,voice:u.voice,mic:u.mic,what:u.what};Object.keys(values).forEach(function(key){var button=box.querySelector('.sugg[data-action="'+key+'"]');if(button)button.textContent=values[key];});}
 localizeChat();
 if(typeof window.refreshGuideLanguage==='function')window.refreshGuideLanguage();
}
function restoreSuggestions(box){state.languageMenuOpen=false;box.classList.remove('language-menu-open');box.innerHTML=state.savedSuggestions||'';localizeSuggestions();if(typeof window.refreshSuggestionVisibility==='function')window.refreshSuggestionVisibility();else box.style.display='flex';}
state.promise=detect();
window.WM_I18N={
 getLanguage:function(){return state.language;},
 getLanguageName:function(){return ui().languageName;},
 getVoice:function(){return VOICE[state.language]||VOICE['zh-Hant'];},
 getUI:function(){return ui();},
 getSpeechLanguage:function(){return ({'zh-Hant':'zh-TW','zh-Hans':'zh-CN','en':'en-US','ja':'ja-JP','ko':'ko-KR'})[state.language]||'zh-TW';},
 formatChatMeta:formatChatMeta,
 localizeChat:localizeChat,
 ready:function(){return state.promise;},
 localize:translate,
 setLanguage:function(lang){if(LANG[lang]){state.language=lang;state.ready=true;try{sessionStorage.setItem('wm_guide_language',lang);}catch(e){}localizeSuggestions();try{window.dispatchEvent(new CustomEvent('wm-language-changed',{detail:{language:lang}}));}catch(e){}}},
 localizeMany:translateMany,
 openMenu:function(){
  var box=document.getElementById('suggestions');if(!box)return;
  if(state.languageMenuOpen){restoreSuggestions(box);return;}
  state.savedSuggestions=box.innerHTML;state.languageMenuOpen=true;box.innerHTML='';box.classList.add('language-menu-open');box.style.display='flex';
  var title=document.createElement('div');title.className='sg-label';title.setAttribute('data-language-label','1');title.textContent=ui().translate;box.appendChild(title);
  [['English','en'],['日本語','ja'],['한국어','ko'],['简体中文','zh-Hans'],['繁體中文','zh-Hant']].forEach(function(x){
   var b=document.createElement('button');b.type='button';b.className='sugg language-sugg';b.textContent=(x[1]===state.language?'✓ ':'')+x[0];
   b.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();window.WM_I18N.setLanguage(x[1]);try{window.parent.postMessage({ns:'avatar-widget',type:'action',action:{action:'translate',target:x[1]}},PARENT_ORIGIN);}catch(e){}restoreSuggestions(box);if(typeof window.showBubble==='function'){var notices={'zh-Hant':'已切換為繁體中文。','zh-Hans':'已切換為簡體中文。','en':'Language changed to English.','ja':'表示言語を日本語に変更しました。','ko':'표시 언어를 한국어로 변경했습니다。'};window.showBubble(notices[x[1]]||x[0]);}},{once:true});
   box.appendChild(b);
  });
 }
};
state.promise.then(function(){state.ready=true;var b=document.getElementById('btn-llm');if(b){b.textContent='🌐';b.setAttribute('aria-label',ui().selectLanguage);b.title=ui().selectLanguage;if(!b.dataset.wmLanguageBound){b.dataset.wmLanguageBound='1';b.addEventListener('click',function(event){event.preventDefault();window.WM_I18N.openMenu();});}}localizeSuggestions();try{window.parent.postMessage({ns:'avatar-widget',type:'visitor-locale',language:state.language,country:state.country},PARENT_ORIGIN);}catch(e){}});
})();