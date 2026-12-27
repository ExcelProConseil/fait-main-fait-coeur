(function(){
  var pages=[["index.html","Accueil"],["boutique.html","Boutique"],["a-propos.html","À propos"],["contact.html","Contact"],["panier.html","Panier"]];
  var cur=location.pathname.split("/").pop()||"index.html";
  document.querySelector("header").innerHTML='<a class="logo" href="index.html">FAIT MAIN FAIT CŒUR</a><nav>'+
    pages.map(function(p){return '<a href="'+p[0]+'"'+(p[0]===cur?' class="on"':'')+'>'+p[1]+(p[0]==="panier.html"?' (<span id="nb-panier">0</span>)':'')+'</a>'}).join("")+'</nav>';
  document.querySelector("footer").innerHTML='© '+new Date().getFullYear()+' FAIT MAIN FAIT CŒUR — Confections d’articles textiles · <a href="mentions.html">Mentions légales &amp; CGV</a>';
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

  // Barre fixe en bas de l'écran sur téléphone : catégories, panier, contact (pas sur les pages d'administration)
  if(!/^(admin|commandes|statistiques|textes|cartes)/.test(cur)){
    var lienCat=function(id){return (cur==="boutique.html"?"":"boutique.html")+"#"+id};
    var bm=document.createElement("nav");bm.className="barre-mob";bm.setAttribute("aria-label","Menu rapide");
    bm.innerHTML='<div class="barre-cats" id="barre-cats" hidden></div>'+
      '<button type="button" id="bm-cats" aria-expanded="false" aria-controls="barre-cats"><span aria-hidden="true">☰</span>Catégories</button>'+
      '<a href="panier.html"><span aria-hidden="true">🛒</span>Panier (<span id="nb-panier2">0</span>)</a>'+
      '<a href="contact.html"><span aria-hidden="true">✉</span>Contact</a>';
    document.body.appendChild(bm);
    var bc=document.getElementById("barre-cats"),bb=document.getElementById("bm-cats");
    window.fmfcBarreCats=function(cats){
      bc.innerHTML=cats.map(function(c){return '<a href="'+lienCat(c.id)+'">'+esc(c.titre)+'</a>'}).join("")};
    window.fmfcBarreCats(window.CATEGORIES||[]);
    var fermer=function(){bc.hidden=true;bb.setAttribute("aria-expanded","false")};
    bb.onclick=function(){var o=bc.hidden;bc.hidden=!o;bb.setAttribute("aria-expanded",String(o))};
    bc.onclick=function(e){if(e.target.closest("a"))fermer()};
    document.addEventListener("click",function(e){if(!bm.contains(e.target))fermer()});
  }


  // Texte simple -> HTML : paragraphes séparés par une ligne vide, **gras**, [texte](lien)
  window.fmfcTexte=function(t){
    return String(t||"").replace(/\r/g,"").split(/\n\s*\n/).map(function(p){
      p=p.trim();if(!p)return "";
      var h=esc(p).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>");
      h=h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|[a-z0-9\-]+\.html)\)/g,function(m,txt,u){
        var ext=/^https?:/.test(u);return '<a href="'+u+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+txt+'</a>'});
      return "<p>"+h.replace(/\n/g,"<br>")+"</p>"}).join("");
  };

  // ----- Panier (mémorisé dans le navigateur du client) -----
  function lirePanier(){try{return (JSON.parse(localStorage.getItem("fmfc_panier"))||[]).map(function(l){l.qte=1;return l})}catch(e){return []}}
  function ecrirePanier(p){try{localStorage.setItem("fmfc_panier",JSON.stringify(p))}catch(e){}majBadge()}
  function majBadge(){var n=lirePanier().reduce(function(s,l){return s+l.qte},0),b=document.getElementById("nb-panier"),b2=document.getElementById("nb-panier2");if(b)b.textContent=n;if(b2)b2.textContent=n}
  majBadge();
  var LISTE=[],DISPO={};
  function jeton(){
    try{var t=localStorage.getItem("fmfc_jeton");
      if(!t){t=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)),function(b){return ("0"+b.toString(16)).slice(-2)}).join("");localStorage.setItem("fmfc_jeton",t)}
      return t}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)}
  }

  // Accueil : les 6 univers
  // Titres, textes et photos des 6 univers (modifiables dans l'administration)
  function fusion(rows){
    return CATEGORIES.map(function(c){
      var r=(rows||[]).filter(function(x){return x.id===c.id})[0]||{};
      return {id:c.id,titre:r.titre||c.titre,texte:r.texte||c.texte,image:r.image_url||c.image};
    });
  }
  var cf=window.CONFIG;
  var UP=(cf.supabaseUrl&&cf.supabaseUrl.indexOf("A-REMPLACER")<0)
    ? fetch(cf.supabaseUrl+"/rest/v1/univers?select=*",{headers:{apikey:cf.supabaseKey}}).then(function(r){return r.ok?r.json():[]}).catch(function(){return []})
    : Promise.resolve([]);
  UP.then(function(rows){if(window.fmfcBarreCats)window.fmfcBarreCats(fusion(rows))});

  var OK=cf.supabaseUrl&&cf.supabaseUrl.indexOf("A-REMPLACER")<0;
  var IP=OK
    ? fetch(cf.supabaseUrl+"/rest/v1/indisponibles_publics?select=cle,etat",{headers:{apikey:cf.supabaseKey}}).then(function(r){return r.ok?r.json():[]}).catch(function(){return []})
    : Promise.resolve([]);

  // Compteur de visites : anonyme, sans cookie (page vue, date, site d'origine)
  (function(){
    try{
      if(!OK||/^(admin|commandes|statistiques|textes|cartes)/.test(cur)||cur==="404.html")return;
      if(/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent)||navigator.webdriver)return;
      for(var i=0;i<localStorage.length;i++){if(/^sb-.*-auth-token$/.test(localStorage.key(i)))return} // pas les visites d'Isabelle
      var ref="";try{var u=new URL(document.referrer);if(u.hostname&&u.hostname!==location.hostname)ref=u.hostname.replace(/^www\./,"").slice(0,100)}catch(e){}
      fetch(cf.supabaseUrl+"/rest/v1/visites",{method:"POST",keepalive:true,
        headers:{apikey:cf.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},
        body:JSON.stringify({page:cur||"index.html",ref:ref})}).catch(function(){});
    }catch(e){}
  })();

  // Boutique : bandeau défilant, texte modifiable depuis l'administration (vide = pas de bandeau)
  var bd=document.getElementById("bandeau");
  if(bd){
    var poser=function(t){
      t=String(t||"").replace(/\s+/g," ").trim();bd.hidden=!t;if(!t)return;
      var sp=bd.querySelector("span");sp.textContent=t;sp.style.animationDuration=Math.max(14,Math.round(t.length*0.22))+"s"};
    var DEF="FAIT MAIN FAIT CŒUR vous souhaite de belles fêtes de fin d’année.";
    if(!OK)poser(DEF);
    else fetch(cf.supabaseUrl+"/rest/v1/pages_texte?select=contenu&id=eq.bandeau",{headers:{apikey:cf.supabaseKey}})
      .then(function(r){return r.ok?r.json():null})
      .then(function(rows){if(rows)poser(rows[0]?rows[0].contenu:DEF)})
      .catch(function(){});
  }

  // Page À propos : texte modifiable depuis l'administration
  var apr=document.getElementById("texte-apropos");
  if(apr&&OK){
    fetch(cf.supabaseUrl+"/rest/v1/pages_texte?select=contenu&id=eq.a-propos",{headers:{apikey:cf.supabaseKey}})
      .then(function(r){return r.ok?r.json():[]})
      .then(function(rows){if(rows[0]&&rows[0].contenu&&rows[0].contenu.trim())apr.innerHTML=window.fmfcTexte(rows[0].contenu)})
      .catch(function(){});
  }

  // Accueil : les 6 univers
  var un=document.getElementById("univers");
  if(un){
    UP.then(function(rows){
      un.innerHTML=fusion(rows).map(function(c){
        return '<a class="card cadre" href="boutique.html#'+c.id+'"><div class="img"><img src="'+esc(c.image)+'" alt="'+esc(c.titre)+'" onerror="this.remove()"></div><div class="body"><h3>'+esc(c.titre)+'</h3>'+(c.texte?'<p>'+esc(c.texte)+'</p>':'')+'</div></a>';
      }).join("");
    });
  }

  // Boutique : produits par catégorie
  var el=document.getElementById("produits");
  function charger(){
    var c=window.CONFIG;
    if(!c.supabaseUrl||c.supabaseUrl.indexOf("A-REMPLACER")>=0)return Promise.resolve(PRODUITS);
    return fetch(c.supabaseUrl+"/rest/v1/produits?select=*&order=ordre.asc,created_at.asc",{headers:{apikey:c.supabaseKey}})
      .then(function(r){return r.ok?r.json():Promise.reject()})
      .then(function(rows){return rows.map(function(r){return {nom:r.nom,prix:r.prix,image:r.image_url||"",description:r.description||"",categorie:r.categorie||"",id:r.id,variantes:Array.isArray(r.variantes)?r.variantes:[]}})})
      .catch(function(){return null});
  }
  function etatDe(cle){return DISPO[cle]||null}
  function carte(p){
    var vs=p.variantes||[];
    var dispo=vs.length?vs.map(function(v){return etatDe(p.id+"|"+v.nom)}):[etatDe(p.id)];
    var libre=-1;for(var q=0;q<dispo.length;q++){if(!dispo[q]){libre=q;break}}
    var cour=libre<0?0:libre;
    var tousVendus=libre<0&&dispo.every(function(d){return d==="vendu"});
    var action=p.prix==null
      ? '<a class="btn" href="contact.html?produit='+encodeURIComponent(p.nom)+'">Demander un prix</a>'
      : libre<0
        ? '<button class="btn" disabled>'+(tousVendus?'Vendu':'Réservé pour le moment')+'</button>'
        : '<button class="btn add">Ajouter au panier</button>';
    var photo=vs.length?vs[cour].image_url:p.image;
    var img=photo?'<img src="'+esc(photo)+'" alt="'+esc(p.nom)+'" onerror="this.remove()">':'';
    var vars=vs.length?'<div class="vars">'+vs.map(function(v,k){
      var d=dispo[k];
      return '<button type="button" class="vari'+(k===cour?' sel':'')+(d?' indispo':'')+'" data-k="'+k+'"'+(d?' disabled':'')+' title="'+esc(v.nom)+(d?(d==="vendu"?' (vendu)':' (réservé)'):'')+'"><img src="'+esc(v.image_url)+'" alt="'+esc(v.nom)+'"><span>'+esc(v.nom)+(d?(d==="vendu"?'<br>vendu':'<br>réservé'):'')+'</span></button>';
    }).join("")+'</div>':'';
    return '<article class="card'+(libre<0?' indispo':'')+'" data-i="'+LISTE.indexOf(p)+'" data-v="'+cour+'"><div class="img">'+img+'</div><div class="body"><h3>'+esc(p.nom)+'</h3><p>'+esc(p.description)+'</p>'+vars+'<div class="prix">'+(p.prix==null?'Prix sur demande':String(p.prix).replace(".",",")+' €')+'</div>'+action+'</div></article>';
  }
  if(el){
    Promise.all([charger(),UP,IP]).then(function(res){
      var liste=res[0],CATS=fusion(res[1]);
      DISPO={};(res[2]||[]).forEach(function(d){DISPO[d.cle]=d.etat});
      if(!liste){el.innerHTML="<p>La boutique est momentanément indisponible, merci de revenir plus tard.</p>";return}
      LISTE=liste;
      var html=CATS.map(function(c){
        var l=liste.filter(function(p){return p.categorie===c.id});
        return '<section id="'+c.id+'"><h2>'+esc(c.titre)+'</h2>'+
          (l.length?'<div class="grid">'+l.map(carte).join("")+'</div>':'<p class="muted">De nouvelles confections arrivent bientôt.</p>')+'</section>';
      }).join("");
      var autres=liste.filter(function(p){return !CATS.some(function(c){return c.id===p.categorie})});
      if(autres.length)html+='<section id="autres"><h2>Autres confections</h2><div class="grid">'+autres.map(carte).join("")+'</div></section>';
      el.innerHTML=html;
      var mc=document.getElementById("menu-cat");
      if(mc)mc.innerHTML="<strong>Les catégories</strong>"+CATS.map(function(c){return '<a href="#'+c.id+'">'+esc(c.titre)+'</a>'}).join("");
      var ld=liste.filter(function(p){return p.prix!=null}).map(function(p){
        var v=(p.variantes||[])[0];
        return {"@type":"Product",name:p.nom,description:p.description||p.nom,image:(v&&v.image_url)||p.image||undefined,
          brand:{"@type":"Brand",name:"FAIT MAIN FAIT CŒUR"},
          offers:{"@type":"Offer",price:Number(p.prix).toFixed(2),priceCurrency:"EUR",availability:"https://schema.org/InStock",url:location.origin+"/boutique.html"}};
      });
      if(ld.length){var sc=document.createElement("script");sc.type="application/ld+json";sc.textContent=JSON.stringify({"@context":"https://schema.org","@graph":ld});document.head.appendChild(sc)}
      el.onclick=function(e){
        var vb=e.target.closest(".vari");
        if(vb){
          var art=vb.closest("article"),p=LISTE[+art.dataset.i],k=+vb.dataset.k;
          art.dataset.v=k;
          art.querySelectorAll(".vari").forEach(function(x){x.classList.toggle("sel",x===vb)});
          var im=art.querySelector(".img img");if(im)im.src=p.variantes[k].image_url;
          return;
        }
        var b=e.target.closest(".add");if(!b)return;
        var art2=b.closest("article"),p2=LISTE[+art2.dataset.i],v=(p2.variantes||[])[+art2.dataset.v];
        var cle=v?p2.id+"|"+v.nom:p2.id,nom=v?p2.nom+" – "+v.nom:p2.nom;
        var pn=lirePanier(),l=pn.filter(function(x){return x.id===cle})[0];
        if(l){b.textContent="Déjà dans votre panier (pièce unique)";setTimeout(function(){b.textContent="Ajouter au panier"},2500);return}
        pn.push({id:cle,nom:nom,prix:p2.prix,qte:1,image:(v&&v.image_url)||p2.image||""});
        ecrirePanier(pn);b.textContent="Ajouté ✔";setTimeout(function(){b.textContent="Ajouter au panier"},1500)};
      if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
    });
  }

  // Page panier
  var pe=document.getElementById("panier");
  if(pe){
    var liv="locker",carte=null,coord={nom:"",adresse:"",email:"",tel:"",point:""}; // carte : {code, dispo} une fois vérifiée par le serveur
    var fmt=function(n){return n.toFixed(2).replace(".",",")+" €"};
    var rendrePanier=function(){
      var pn=lirePanier();
      if(!pn.length){pe.innerHTML='<p>Votre panier est vide.</p><a class="btn" href="boutique.html">Voir la boutique</a>';return}
      var sous=0;pn.forEach(function(l){sous+=l.prix*l.qte});
      var PORTS={locker:3,domicile:6,atelier:0},MODES={locker:"Mondial Relay - Locker/Point",domicile:"Mondial Relay - Domicile",atelier:"Retrait à l’atelier"};
      var port=PORTS[liv],total=sous+port;
      var reduc=carte?Math.min(carte.dispo,sous):0,apayer=Math.round((total-reduc)*100)/100;
      pe.innerHTML='<table class="tbl"><thead><tr><th>Article</th><th>Prix</th><th></th></tr></thead><tbody>'+
        pn.map(function(l,i){return '<tr><td>'+esc(l.nom)+'</td><td>'+fmt(l.prix)+'</td><td><button class="q" data-a="x" data-i="'+i+'" title="Retirer">✕</button></td></tr>'}).join("")+
        '</tbody></table>'+
        '<p><label><input type="radio" name="liv" value="locker"'+(liv==="locker"?' checked':'')+'> Livraison en Locker/Point Mondial Relay : 3 €</label><br>'+
        '<label><input type="radio" name="liv" value="domicile"'+(liv==="domicile"?' checked':'')+'> Livraison à domicile via Mondial Relay : 6 €</label><br>'+
        '<label><input type="radio" name="liv" value="atelier"'+(liv==="atelier"?' checked':'')+'> Retrait directement à l’atelier à Evreux (27) : Gratuit</label></p>'+
        '<fieldset class="coord"><legend>Vos coordonnées (obligatoires)</legend>'+
          '<label for="c-nom">Nom et prénom</label><input id="c-nom" autocomplete="name" maxlength="200" value="'+esc(coord.nom)+'">'+
          '<label for="c-adresse">Adresse postale</label><textarea id="c-adresse" rows="3" autocomplete="street-address" maxlength="500">'+esc(coord.adresse)+'</textarea>'+
          '<label for="c-email">E-mail</label><input id="c-email" type="email" autocomplete="email" maxlength="200" value="'+esc(coord.email)+'">'+
          '<label for="c-tel">Téléphone (obligatoire pour les envois Mondial Relay)</label><input id="c-tel" type="tel" autocomplete="tel" maxlength="20" value="'+esc(coord.tel)+'">'+
          '<label for="c-point">Nom du Locker/Point Mondial Relay souhaité</label><input id="c-point" maxlength="200" value="'+esc(coord.point)+'">'+
          '<small class="muted">Ces informations servent uniquement à traiter votre commande (voir les <a href="mentions.html">mentions légales</a>).</small></fieldset>'+
        (carte?'<p>Carte cadeau <strong>'+esc(carte.code)+'</strong> appliquée : −'+fmt(reduc)+' <button class="btn alt" id="retirer-carte" type="button">Retirer</button></p>':
          '<p><label for="codecarte">Carte cadeau ou bon d’achat : saisissez votre code</label><br><span class="row"><input id="codecarte" type="text" autocomplete="off" maxlength="24" placeholder="Votre code" style="max-width:220px"> <button class="btn alt" id="appliquer" type="button">Appliquer</button></span><br><span id="retour-carte" class="muted"></span></p>')+
        '<p>Sous-total : '+fmt(sous)+'<br>Livraison : '+fmt(port)+(carte?'<br>Carte cadeau (articles uniquement) : −'+fmt(reduc):'')+'<br><strong>Total à payer : '+fmt(apayer)+'</strong></p>'+
        '<div class="row"><button class="btn" id="cb">'+(apayer===0?'Valider ma commande (réglée par carte cadeau)':'Payer par carte bancaire (CB)')+'</button></div>'+
        '<p class="muted">Paiement sécurisé par carte bancaire (CB).</p>';
      [["c-nom","nom"],["c-adresse","adresse"],["c-email","email"],["c-tel","tel"],["c-point","point"]].forEach(function(x){var e=document.getElementById(x[0]);if(e)e.oninput=function(){coord[x[1]]=e.value}});
      var ba=document.getElementById("appliquer"),br=document.getElementById("retirer-carte");
      if(br)br.onclick=function(){carte=null;rendrePanier()};
      if(ba)ba.onclick=function(){
        var champ=document.getElementById("codecarte"),ret=document.getElementById("retour-carte");
        var code=champ.value.toUpperCase().replace(/\s+/g,"");
        if(!/^[A-Z0-9-]{4,24}$/.test(code)){ret.textContent="Ce code ne semble pas valide.";return}
        ba.disabled=true;ret.textContent="Vérification…";
        fetch(CONFIG.supabaseUrl+"/functions/v1/swift-processor",{method:"POST",headers:{apikey:CONFIG.supabaseKey,"Content-Type":"application/json"},
          body:JSON.stringify({action:"verifier",code:code,token:jeton()})})
          .then(function(r){return r.json()}).then(function(j){
            if(j&&j.ok){carte={code:code,dispo:Number(j.disponible)};rendrePanier()}
            else{ret.textContent="Code inconnu ou carte déjà utilisée.";ba.disabled=false}})
          .catch(function(){ret.textContent="Vérification impossible pour le moment. Réessayez dans un instant.";ba.disabled=false})};
      pe.querySelectorAll('input[name=liv]').forEach(function(r){r.onchange=function(){liv=r.value;rendrePanier()}});
      pe.querySelectorAll(".q").forEach(function(b){b.onclick=function(){
        var p=lirePanier(),i=+b.dataset.i;
        if(b.dataset.a==="p")p[i].qte++;else if(b.dataset.a==="m")p[i].qte--;else p[i].qte=0;
        ecrirePanier(p.filter(function(l){return l.qte>0}));rendrePanier()}});
      var payer=function(){
        var nom=coord.nom.trim(),adr=coord.adresse.trim(),mail=coord.email.trim(),tel=coord.tel.trim(),point=liv==="locker"?coord.point.trim():"";
        var manque=!nom?"c-nom":!adr?"c-adresse":!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)?"c-email":null;
        if(manque){alert(manque==="c-email"?"Merci d’indiquer une adresse e-mail valide.":"Merci de remplir vos coordonnées : nom et prénom, adresse postale et e-mail.");
          var ch=document.getElementById(manque);if(ch)ch.focus();return}
        var chiffres=tel.replace(/\D/g,"").length;
        if(liv!=="atelier"&&(chiffres<9||chiffres>15)){alert("Merci d’indiquer un numéro de téléphone valide : il est obligatoire pour les envois Mondial Relay.");document.getElementById("c-tel").focus();return}
        if(liv==="locker"&&!point){alert("Merci d’indiquer le nom du Locker ou du Point Mondial Relay souhaité.");document.getElementById("c-point").focus();return}
        var b=document.getElementById("cb");if(b)b.disabled=true;
        var ref="FMFC-"+Date.now().toString(36).toUpperCase().slice(-5)+Math.random().toString(36).slice(2,5).toUpperCase();
        var tk=jeton();
        var echec=function(){alert("Le paiement en ligne est momentanément indisponible. Merci de réessayer dans un instant ou de me contacter via l’onglet Contact.");if(b)b.disabled=false};
        // 1) on note et on réserve la commande ; 2) le serveur crée le paiement ; 3) on envoie le client sur la page de paiement sécurisée
        fetch(CONFIG.supabaseUrl+"/rest/v1/commandes",{method:"POST",
          headers:{apikey:CONFIG.supabaseKey,"Content-Type":"application/json",Prefer:"return=minimal"},
          body:JSON.stringify({reference:ref,token:tk,articles:pn.map(function(l){return {id:l.id,nom:l.nom,prix:l.prix,image:l.image||""}}),sous_total:sous,livraison:port,total:total,
            mode_livraison:MODES[liv],client:nom,adresse:adr,email:mail,telephone:tel,point_relais:point})})
          .then(function(r){return r.ok?null:r.json().catch(function(){return {}})})
          .then(function(err){
            if(err){
              if(String(err.message||"").indexOf("INDISPONIBLE:")===0){
                var cle=String(err.message).slice(13),p=lirePanier(),it=p.filter(function(l){return l.id===cle})[0];
                alert("Désolée, « "+(it?it.nom:"un article")+" » vient d’être réservé ou vendu : c’est une pièce unique. Je le retire de votre panier.");
                ecrirePanier(p.filter(function(l){return l.id!==cle}));rendrePanier();return}
              return echec()}
            return fetch(CONFIG.supabaseUrl+"/functions/v1/swift-processor",{method:"POST",
              headers:{apikey:CONFIG.supabaseKey,"Content-Type":"application/json"},
              body:JSON.stringify({reference:ref,token:tk,code:carte?carte.code:""})})
              .then(function(r){return r.json()})
              .then(function(j){
                if(j&&j.gratuit){location.href="merci.html";return}
                if(j&&j.error&&/Carte cadeau/.test(j.error)){alert("Cette carte cadeau n’est plus utilisable (déjà utilisée ou solde épuisé). Je l’enlève de votre panier.");carte=null;rendrePanier();return}
                if(j&&j.url&&/^https:\/\/checkout\.sumup\.com\//.test(j.url))location.href=j.url;else echec()})})
          .catch(echec)};
      var bcb=document.getElementById("cb");
      if(bcb)bcb.onclick=payer;
    };
    rendrePanier();
    window.addEventListener("pageshow",function(e){if(e.persisted)rendrePanier()}); // retour depuis la page de paiement : bouton réactivé
  }

  var f=document.getElementById("contact");
  if(f){
    var q=new URLSearchParams(location.search).get("produit");
    if(q)f.message.value="Bonjour, je souhaite un devis pour : "+q+"\n";
    f.onsubmit=function(e){e.preventDefault();
      location.href="mailto:"+CONFIG.contact+"?subject="+encodeURIComponent("Message de "+f.nom.value)+"&body="+encodeURIComponent(f.message.value+"\n\n"+f.nom.value+" ("+f.email.value+")");};
  }
})();
