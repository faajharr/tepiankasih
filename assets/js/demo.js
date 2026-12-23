(function(){
  "use strict";
  var TK=window.TepianKasih;
  if(!TK) return;
  var id=new URLSearchParams(window.location.search).get("template")||"anyaman-songket";
  var tpl=TK.templateById(id);
  /* Pratinjau selalu mulai bersih dari sampul: data peraga dibuat tiap
     halaman dibuka, jawaban dan posisi gulir sebelumnya tidak terbawa. */
  var draft=TK.exampleDraft(tpl.id);
  draft.rsvp=[
    {id:"demo-1",name:"Bapak Ahmad & Keluarga",status:"ya",message:"Barakallah, lancar sampai hari H.",hidden:false,partySize:2,createdAt:""},
    {id:"demo-2",name:"Kak Rina",status:"ya",message:"Selamat ya, Aisyah & Rizky.",hidden:false,partySize:1,createdAt:""}
  ];
  document.title="Pratinjau "+tpl.name+" TepianKasih";
  var pick=document.getElementById("demoPickBtn");
  if(pick) pick.href="dashboard.html?pilih="+encodeURIComponent(tpl.id);
  var loading=document.getElementById("demoLoading");
  if(loading) loading.textContent="Pratinjau "+tpl.name+" · paket "+tpl.package;
  TK.openGuestInvitation({kind:"demo",draft:draft,localDraft:draft,
    guestName:"Bapak Ahmad & Keluarga",linkSlug:"",countOpen:false},null);
  var bar=document.getElementById("guestBarTitle");
  if(bar) bar.textContent="Pratinjau: "+tpl.name+" · "+tpl.package+(tpl.tanpaWajah?" · Tanpa Wajah":"");
  var note=document.getElementById("guestNote");
  if(note) note.textContent="Template "+tpl.name+" paket "+tpl.package+". Nama, foto, tanggal, dan lagu pilihan kalian akan tampil di sini. "+
    (tpl.package!=="Perunggu"?"Paket "+tpl.package+" bisa membuat Link Khusus dengan nama tamu seperti di sampul ini."
       :"Paket "+tpl.package+" memakai link undangan polosan setelah pembayaran lunas.")+
    (TK.hasFeature(draft,"noWatermark")?" Paket Emas tampil tanpa tulisan Dibuat dengan TepianKasih."
      :" Tulisan kecil Dibuat dengan TepianKasih di bagian bawah adalah tanda paket "+tpl.package+".");
})();
