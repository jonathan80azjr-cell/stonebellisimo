/* The estimate form, on the homepage and on every service and area page. */
(function(){var $=function(q){return document.querySelector(q)};if(!$('#ef'))return;
  /* estimate form: same endpoint and fields as the live site */
  var ef=$('#ef'),fd=$('#fd'),pn=$('#pn'),fm=$('#fm');
  fm.onchange=function(){if(fm.value==='Porcelain'&&pn.showModal)pn.showModal()};
  pn.setAttribute('data-lenis-prevent','');$('#pnk').onclick=function(){pn.close()};$('#pns').onclick=function(){fm.value='Help me choose';pn.close();fm.focus()};
  function bad(id,b){var e=$('#'+id);e.setAttribute('aria-invalid',b);$('#'+id+'-e').hidden=!b;return b?e:null}
  function test(id){var v=$('#'+id).value.trim();return id==='fn'?!v:id==='fp'?v.replace(/\D/g,'').length<10:!!v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
  ['fn','fp','fe'].forEach(function(id){$('#'+id).addEventListener('input',function(){if(this.getAttribute('aria-invalid')==='true'&&!test(id))bad(id,false)})});
  ef.onsubmit=function(ev){ev.preventDefault();
    var first=['fn','fp','fe'].map(function(id){return bad(id,test(id))}).filter(Boolean)[0];if(first)return first.focus();
    var b=$('#fs'),v=function(i){return $('#'+i).value.trim()};if(b.disabled)return;b.disabled=true;b.textContent='Sending your request';
    var msg='Project: '+v('ft')+'\nMaterial: '+fm.value+'\nAddress: '+(v('fa')||'Not provided')+'\nNotes: '+(v('fo')||'None');
    SB.send({fullName:v('fn'),phone:v('fp'),email:v('fe'),projectType:v('ft'),material:fm.value,message:msg,company:ef.company.value,source:'Website Estimate Form - '+(ef.dataset.from||'Website')}).then(function(){ef.hidden=true;fd.innerHTML='<h3>We have your request</h3><p>Thanks. We’ll be in touch within one business day. Need us sooner? Call <a class="plain" href="tel:+12015531919">201.553.1919</a>.</p>';fd.hidden=false;fd.focus()
    }).catch(function(){fd.innerHTML='<p style="margin-top:28px">Your request didn’t go through, and nothing you typed was lost. Try again, or call <a class="plain" href="tel:+12015531919">201.553.1919</a>.</p>';fd.hidden=false;fd.focus()
    }).then(function(){b.disabled=false;b.textContent='Get my free estimate'})};
if(ef.dataset.project)$('#ft').value=ef.dataset.project;if(ef.dataset.material)fm.value=ef.dataset.material;if($('#ft').selectedIndex<0)$('#ft').selectedIndex=0;if(fm.selectedIndex<0)fm.selectedIndex=0;
})();
