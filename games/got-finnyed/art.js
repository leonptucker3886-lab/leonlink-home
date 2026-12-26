/* Got Finny'd — custom vector art, character busts, Finny's animated head, backdrops. */
(function(){
  'use strict';
  var GF = window.GF = window.GF || {};

  GF.speakers = {
    finny: { name:'Finny', role:"Leon's cousin's son", bg:'#263616', accent:'#b9d95d', soft:'#dff0a6' },
    ruby:  { name:'Aunt Ruby', role:'Keeper of the bingo jar', bg:'#481b20', accent:'#f28d7c', soft:'#ffd7cc' },
    peg:   { name:'Ranger Peg', role:'Fairgrounds free-throw judge', bg:'#243926', accent:'#eccb6a', soft:'#fff0bf' },
    earl:  { name:'Big Earl', role:'Flea market arm-wrestling champ', bg:'#3d2b1a', accent:'#f2a558', soft:'#ffe1bd' },
    june:  { name:'Professor June', role:'Bone Hollow paleontologist', bg:'#2d2945', accent:'#c8b4f1', soft:'#e9e0ff' },
    opal:  { name:'Officer Opal', role:'Muddy Fork sheriff’s office', bg:'#1c3146', accent:'#92bfe8', soft:'#d9edff' }
  };

  GF.icon = function(name, cls){
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };

  /* ------------------------------------------------------------
     Character busts — used in the dialogue box and the potluck board
     ------------------------------------------------------------ */
  var S = ' stroke="#1b120c" stroke-linejoin="round" stroke-linecap="round"';

  var BUSTS = {
    finny: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#1b2a12"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#3d5428" stroke-width="2"/>' +
      '<path d="M9 120c2-24 22-35 51-35s49 11 51 35z" fill="#9fbd4c" stroke="#12170a" stroke-width="4"/>' +
      '<path d="M38 90c4 12 12 18 22 18s18-6 22-18l8 7c-6 14-16 23-30 23s-24-9-30-23z" fill="#86a33e" stroke="#12170a" stroke-width="3.5"/>' +
      '<path d="M51 100c-1 8-2 13-4 17M69 100c1 8 2 12 4 16" stroke="#f1e8cf" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M253 172c24-4 40 2 43 14-9 9-27 8-44 3z" fill="#16181b" stroke="#08090a" stroke-width="3" transform="translate(-194 -108)"/>' +
      '<path d="M50 72v18c0 13 4 22 10 22s10-9 10-22V72z" fill="#d8a17a" stroke="#22150e" stroke-width="3.5"/>' +
      '<ellipse cx="37" cy="55" rx="6" ry="8" fill="#e4ad85" stroke="#22150e" stroke-width="3"/>' +
      '<ellipse cx="83" cy="55" rx="6" ry="8" fill="#e4ad85" stroke="#22150e" stroke-width="3"/>' +
      '<path d="M40 42c0-12 8-18 20-18s20 6 20 18v18c0 15-7 23-20 23s-20-8-20-23z" fill="#e8b28b" stroke="#22150e" stroke-width="3.5"/>' +
      '<path d="M43 58c2 12 8 17 17 17s15-5 17-17c-3 5-8 7-17 7s-14-2-17-7z" fill="#6f4c39" opacity=".42"/>' +
      '<path d="M44 36c3-4 7-4 9 1 3-6 9-6 12-1 4-5 10-4 14 2-2-11-8-15-18-15s-15 4-17 13z" fill="#4b2e1e" stroke="#22150e" stroke-width="2.5"/>' +
      '<path d="M38 35c0-14 7-22 22-22s22 8 22 22c-7-3-14-4-22-4s-15 1-22 4z" fill="#24282c" stroke="#0a0c0e" stroke-width="3.5"/>' +
      '<path d="M46 31c8 3 20 3 28 0l-.5 5c-8 3-19 3-27 0z" fill="#14171a"/>' +
      '<rect x="54" y="30" width="11" height="7" rx="1.6" fill="#8f6b47" stroke="#22150e" stroke-width="1.8"/>' +
      '<path d="M44 46c4-2 8-1 10 1M66 47c3-2 7-3 10-1" stroke="#3a2417" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="49" cy="53" rx="5.2" ry="3.8" fill="#fbf4e8" stroke="#22150e" stroke-width="1.8"/><ellipse cx="70" cy="53" rx="5.2" ry="3.8" fill="#fbf4e8" stroke="#22150e" stroke-width="1.8"/>' +
      '<circle cx="50" cy="53" r="2.4" fill="#5a3a21"/><circle cx="69.5" cy="53" r="2.4" fill="#5a3a21"/><circle cx="49.2" cy="52.2" r=".8" fill="#fff"/>' +
      '<path d="M59.5 54c-2 4-2 7 0 8 1 .6 2.5 0 3.5-1" stroke="#a46a4c" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M50 68c6 5 14 5 20 0" stroke="#22150e" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M49 68c6 3 14 3 22 0" stroke="#8a4e3e" stroke-width="1.2" fill="none" opacity=".6"/>';
    },
    ruby: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#3b171b"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#6a2a2f" stroke-width="2"/>' +
      '<path d="M8 120c3-23 23-34 52-34s49 11 52 34z" fill="#7a3f4e" stroke="#1b120c" stroke-width="4"/>' +
      '<g fill="#f4d7a2" opacity=".9"><circle cx="25" cy="105" r="2.6"/><circle cx="40" cy="97" r="2"/><circle cx="80" cy="98" r="2.4"/><circle cx="94" cy="108" r="2.6"/><circle cx="67" cy="111" r="1.8"/></g>' +
      '<path d="M33 103c4 9 12 15 27 15s23-6 27-15l4 17H29z" fill="#f1e2c4" stroke="#1b120c" stroke-width="3"/>' +
      '<path d="M51 74v18c0 9 4 14 9 14s9-5 9-14V74z" fill="#b97a56" stroke="#22150e" stroke-width="3.5"/>' +
      '<g fill="#c9c4bc" stroke="#4d4a46" stroke-width="2.2"><circle cx="60" cy="16" r="11"/><circle cx="41" cy="29" r="12"/><circle cx="80" cy="28" r="12"/><circle cx="34" cy="46" r="10"/><circle cx="86" cy="45" r="10"/></g>' +
      '<ellipse cx="37" cy="57" rx="5" ry="7" fill="#c98a63" stroke="#22150e" stroke-width="2.5"/><ellipse cx="83" cy="57" rx="5" ry="7" fill="#c98a63" stroke="#22150e" stroke-width="2.5"/>' +
      '<circle cx="37" cy="66" r="2.6" fill="#f0c867"/><circle cx="83" cy="66" r="2.6" fill="#f0c867"/>' +
      '<path d="M40 42c0-11 8-17 20-17s20 6 20 17v18c0 14-7 22-20 22s-20-8-20-22z" fill="#c98a63" stroke="#22150e" stroke-width="3.5"/>' +
      '<path d="M41 36c8-9 30-9 38 0-2-10-9-14-19-14s-17 4-19 14z" fill="#c9c4bc" stroke="#4d4a46" stroke-width="2.5"/>' +
      '<path d="M44 47c4-3 9-3 12 0M64 47c3-3 8-3 12 0" stroke="#5a3b2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<g fill="none" stroke="#e8b33d" stroke-width="2.4"><circle cx="49" cy="54" r="7"/><circle cx="71" cy="54" r="7"/><path d="M56 54h8M42 52l-5-2M78 52l5-2"/></g>' +
      '<circle cx="49" cy="54" r="2.1" fill="#2b1a12"/><circle cx="71" cy="54" r="2.1" fill="#2b1a12"/>' +
      '<path d="M60 57c-2 3-2 5 0 6" stroke="#8a5a43" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M51 68c5 5 13 5 18 0" stroke="#7d2f3f" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M44 63c-1 3 0 5 2 7M76 63c1 3 0 5-2 7" stroke="#9a654c" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    },
    peg: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#203322"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#3e5a3f" stroke-width="2"/>' +
      '<path d="M8 120c3-23 23-34 52-34s49 11 52 34z" fill="#8a8350" stroke="#1b120c" stroke-width="4"/>' +
      '<path d="M42 90l18 16 18-16 7 8-25 21-25-21z" fill="#b3a368" stroke="#1b120c" stroke-width="3"/>' +
      '<path d="M51 81l9 14 9-14 5 9-14 15-14-15z" fill="#3e6a4d" stroke="#1b120c" stroke-width="2.6"/>' +
      '<path d="M52 72v15c0 8 3 12 8 12s8-4 8-12V72z" fill="#d7a37e" stroke="#22150e" stroke-width="3.5"/>' +
      '<path d="M44 42c-5 6-6 14-5 20l8 4-1-22zM76 42c5 6 6 14 5 20l-8 4 1-22z" fill="#8c4c2c" stroke="#22150e" stroke-width="2.8"/>' +
      '<ellipse cx="37" cy="58" rx="5" ry="7" fill="#d7a37e" stroke="#22150e" stroke-width="2.5"/><ellipse cx="83" cy="58" rx="5" ry="7" fill="#d7a37e" stroke="#22150e" stroke-width="2.5"/>' +
      '<path d="M40 43c0-11 8-17 20-17s20 6 20 17v18c0 14-7 22-20 22s-20-8-20-22z" fill="#e3b18c" stroke="#22150e" stroke-width="3.5"/>' +
      '<g fill="#b07452" opacity=".55"><circle cx="46" cy="60" r="1"/><circle cx="51" cy="63" r=".9"/><circle cx="72" cy="63" r=".9"/><circle cx="75" cy="60" r="1"/><circle cx="59" cy="61" r=".8"/></g>' +
      '<path d="M44 47c4-2 9-2 12 0M64 47c4-2 9-2 12 0" stroke="#6d3a22" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="54" rx="5" ry="3.5" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/><ellipse cx="70" cy="54" rx="5" ry="3.5" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/>' +
      '<circle cx="51" cy="54" r="2.3" fill="#3d6c67"/><circle cx="69" cy="54" r="2.3" fill="#3d6c67"/>' +
      '<path d="M60 55c-1 3-1 5 1 6" stroke="#a56e50" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M51 67c6 3 13 3 19-1" stroke="#7d3c30" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      /* ranger hat */
      '<path d="M28 36c10-5 54-5 64 0 2 3-3 6-8 6H36c-5 0-10-3-8-6z" fill="#55653b" stroke="#1b120c" stroke-width="3.2"/>' +
      '<path d="M40 36c1-15 8-22 20-22s19 7 20 22c-12 4-28 4-40 0z" fill="#65774a" stroke="#1b120c" stroke-width="3.2"/>' +
      '<path d="M42 28c11 3 25 3 36 0" stroke="#2f3a22" stroke-width="4" fill="none"/>' +
      '<path d="M60 7c1-6 2-6 2-6s1 0 2 6z" fill="#e8b33d" stroke="#1b120c" stroke-width="1.4"/>' +
      '<circle cx="60" cy="20" r="3.2" fill="#e8b33d" stroke="#1b120c" stroke-width="1.3"/>';
    },
    earl: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#332313"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#5a4327" stroke-width="2"/>' +
      '<path d="M0 120c2-27 25-39 60-39s58 12 60 39z" fill="#8e3e2e" stroke="#1b120c" stroke-width="4"/>' +
      '<path d="M22 93c8 9 21 14 38 14s30-5 38-14l6 27H16z" fill="#3f5a72" stroke="#1b120c" stroke-width="3.4"/>' +
      '<path d="M34 94l-5 26M86 94l5 26" stroke="#2f4559" stroke-width="2.4"/>' +
      '<circle cx="34" cy="104" r="2.6" fill="#e8b33d"/><circle cx="86" cy="104" r="2.6" fill="#e8b33d"/>' +
      '<path d="M42 91v-4c0-10 36-10 36 0v4" fill="none" stroke="#1b120c" stroke-width="3"/>' +
      '<path d="M45 68v18c0 8 6 14 15 14s15-6 15-14V68z" fill="#c98e64" stroke="#22150e" stroke-width="3.5"/>' +
      '<ellipse cx="31" cy="56" rx="6" ry="9" fill="#c98e64" stroke="#22150e" stroke-width="3"/><ellipse cx="89" cy="56" rx="6" ry="9" fill="#c98e64" stroke="#22150e" stroke-width="3"/>' +
      '<path d="M35 43c0-13 10-20 25-20s25 7 25 20v18c0 16-10 26-25 26s-25-10-25-26z" fill="#d39a6e" stroke="#22150e" stroke-width="3.8"/>' +
      /* big beard */
      '<path d="M36 56c2 16 8 28 24 28s22-12 24-28c-3 7-8 10-12 9-3 2-7 3-12 3s-9-1-12-3c-4 1-9-2-12-9z" fill="#6b4529" stroke="#22150e" stroke-width="3"/>' +
      '<path d="M45 68c3 8 8 13 15 13s12-5 15-13c-4 3-9 5-15 5s-11-2-15-5z" fill="#87603b" opacity=".75"/>' +
      /* trucker cap */
      '<path d="M30 35c2-7 14-11 30-11s28 4 30 11c-3 5-13 8-30 8s-27-3-30-8z" fill="#b8632d" stroke="#1b120c" stroke-width="3.4"/>' +
      '<path d="M42 35c1-15 7-23 18-23s17 8 18 23c-10 4-26 4-36 0z" fill="#d7c59e" stroke="#1b120c" stroke-width="3.2"/>' +
      '<path d="M42 32c11 3 25 3 36 0" stroke="#b8632d" stroke-width="3" fill="none"/>' +
      '<path d="M10 34c8-4 30-4 40-1 2 3-3 6-8 6H16c-5 0-8-3-6-5z" fill="#9a4f22" stroke="#1b120c" stroke-width="3"/>' +
      '<path d="M45 47c4-3 9-3 12-1M63 46c4-2 9-2 12 1" stroke="#3a2417" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="51" cy="53" rx="4.6" ry="3.2" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/><ellipse cx="69" cy="53" rx="4.6" ry="3.2" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/>' +
      '<circle cx="51" cy="53" r="2.2" fill="#40301e"/><circle cx="69" cy="53" r="2.2" fill="#40301e"/>' +
      '<path d="M60 54c-2 3-2 5 0 6 1 .5 2.4 0 3.2-.8" stroke="#9c6344" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M51 71c5 4 13 4 18 0" stroke="#f2dcc2" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    },
    june: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#27233c"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#514975" stroke-width="2"/>' +
      '<path d="M8 120c3-23 23-34 52-34s49 11 52 34z" fill="#bcae86" stroke="#1b120c" stroke-width="4"/>' +
      '<path d="M39 91l21 15 21-15 7 10-28 22-28-22z" fill="#d6c89e" stroke="#1b120c" stroke-width="3"/>' +
      '<path d="M44 92c5 8 11 12 16 12s11-4 16-12l5 6c-6 10-13 16-21 16s-15-6-21-16z" fill="#2f8f97" stroke="#1b120c" stroke-width="2.8"/>' +
      '<path d="M51 73v17c0 8 4 12 9 12s9-4 9-12V73z" fill="#7a4a34" stroke="#22150e" stroke-width="3.5"/>' +
      '<g fill="#35312f" stroke="#181514" stroke-width="2"><circle cx="33" cy="44" r="12"/><circle cx="87" cy="44" r="12"/><circle cx="28" cy="58" r="9"/><circle cx="92" cy="58" r="9"/><circle cx="60" cy="20" r="13"/></g>' +
      '<ellipse cx="38" cy="58" rx="5" ry="7" fill="#8a573e" stroke="#22150e" stroke-width="2.5"/><ellipse cx="82" cy="58" rx="5" ry="7" fill="#8a573e" stroke="#22150e" stroke-width="2.5"/>' +
      '<path d="M40 43c0-12 8-18 20-18s20 6 20 18v18c0 14-7 22-20 22s-20-8-20-22z" fill="#8a573e" stroke="#22150e" stroke-width="3.5"/>' +
      '<path d="M41 37c6-10 32-10 38 0-2-11-8-16-19-16s-17 5-19 16z" fill="#35312f" stroke="#181514" stroke-width="2.4"/>' +
      '<path d="M44 46c4-2 9-2 12 0M64 46c3-2 8-2 12 0" stroke="#201612" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<g fill="none" stroke="#e9c35b" stroke-width="2.3"><circle cx="50" cy="55" r="7"/><circle cx="70" cy="55" r="7"/><path d="M57 55h6M43 53l-5-2M77 53l5-2"/></g>' +
      '<circle cx="50" cy="55" r="2.2" fill="#1c120e"/><circle cx="70" cy="55" r="2.2" fill="#1c120e"/><circle cx="49.3" cy="54.2" r=".7" fill="#fff"/>' +
      '<path d="M60 57c-2 3-2 5 0 6 1 .5 2.4 0 3.2-.7" stroke="#5c3828" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M50 68c6 5 14 5 20 0" stroke="#2e1714" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M51 69c5 2 12 2 18 0" stroke="#f7ead8" stroke-width="1.6" fill="none" opacity=".85"/>' +
      /* sun hat */
      '<path d="M15 37c18-8 72-8 90 0 3 4-4 8-11 8H26c-7 0-14-4-11-8z" fill="#d9c18a" stroke="#1b120c" stroke-width="3.4"/>' +
      '<path d="M34 36c2-17 10-25 26-25s24 8 26 25c-16 6-36 6-52 0z" fill="#e7d29f" stroke="#1b120c" stroke-width="3.4"/>' +
      '<path d="M35 29c16 5 34 5 50 0" stroke="#7c3f4c" stroke-width="5" fill="none"/>' +
      '<path d="M78 20c8 2 12 8 13 14-5 1-9 0-13-3z" fill="#d9c18a" stroke="#1b120c" stroke-width="2.4" transform="rotate(24 78 20)"/>';
    },
    opal: function(){
      return '' +
      '<circle cx="60" cy="60" r="58" fill="#172a3d"/>' +
      '<circle cx="60" cy="60" r="58" fill="none" stroke="#345473" stroke-width="2"/>' +
      '<path d="M7 120c3-23 23-34 53-34s50 11 53 34z" fill="#1f3551" stroke="#0c1118" stroke-width="4"/>' +
      '<path d="M40 90l20 16 20-16 8 10-28 20-28-20z" fill="#2a4668" stroke="#0c1118" stroke-width="3"/>' +
      '<path d="M50 92l10 10 10-10" stroke="#0c1118" stroke-width="3" fill="none"/>' +
      '<path d="M32 91l17-9 5 9-17 9z" fill="#223b5b" stroke="#0c1118" stroke-width="2.6"/>' +
      '<g transform="translate(76 93)"><path d="M0-8l2.4 4.9 5.4.8-3.9 3.8.9 5.4L0 4.3l-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#e8b33d" stroke="#1b120c" stroke-width="1.6"/></g>' +
      '<path d="M52 72v17c0 8 3 12 8 12s8-4 8-12V72z" fill="#9a6547" stroke="#22150e" stroke-width="3.5"/>' +
      '<g fill="#1d1a19" stroke="#0f0d0c" stroke-width="2.2"><circle cx="60" cy="18" r="10"/><circle cx="82" cy="38" r="8"/><circle cx="38" cy="38" r="8"/><circle cx="86" cy="56" r="6"/></g>' +
      '<ellipse cx="38" cy="58" rx="5" ry="7" fill="#a87251" stroke="#22150e" stroke-width="2.5"/><ellipse cx="82" cy="58" rx="5" ry="7" fill="#a87251" stroke="#22150e" stroke-width="2.5"/>' +
      '<circle cx="38" cy="66" r="1.8" fill="#e8b33d"/><circle cx="82" cy="66" r="1.8" fill="#e8b33d"/>' +
      '<path d="M40 43c0-12 8-18 20-18s20 6 20 18v18c0 14-7 22-20 22s-20-8-20-22z" fill="#a87251" stroke="#22150e" stroke-width="3.5"/>' +
      '<path d="M42 39c5-9 31-9 36 0-2-11-8-16-18-16s-16 5-18 16z" fill="#1d1a19" stroke="#0f0d0c" stroke-width="2.4"/>' +
      '<path d="M44 47c4-2 9-2 12 1M64 48c3-3 8-3 12-1" stroke="#181412" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="55" rx="5" ry="3.4" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/><ellipse cx="70" cy="55" rx="5" ry="3.4" fill="#fffaf0" stroke="#22150e" stroke-width="1.7"/>' +
      '<circle cx="50" cy="55" r="2.3" fill="#3b2a1d"/><circle cx="70" cy="55" r="2.3" fill="#3b2a1d"/>' +
      '<path d="M60 56c-1 3-1 5 1 6" stroke="#77492f" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M52 68c5 2 11 2 16-1" stroke="#4a231c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      /* campaign hat */
      '<path d="M20 36c14-6 66-6 80 0 2 3-4 6-9 6H29c-5 0-11-3-9-6z" fill="#1b2d45" stroke="#0c1118" stroke-width="3.2"/>' +
      '<path d="M40 36c2-13 8-21 20-21s18 8 20 21c-12 4-28 4-40 0z" fill="#243b5a" stroke="#0c1118" stroke-width="3.2"/>' +
      '<path d="M42 31c11 3 25 3 36 0" stroke="#e8b33d" stroke-width="3.6" fill="none"/>' +
      '<path d="M60 10l1.5 5 4.6.7-3.3 3.2.8 4.6-3.6-2.2-3.6 2.2.8-4.6-3.3-3.2 4.6-.7z" fill="#e8b33d" stroke="#1b120c" stroke-width="1.2"/>';
    }
  };

  /* returns a complete <svg> bust for a speaker id */
  GF.bust = function(id, cls){
    var fn = BUSTS[id] || BUSTS.finny;
    return '<svg class="bust' + (cls ? ' ' + cls : '') + '" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' + fn() + '</svg>';
  };

  /* ------------------------------------------------------------
     Finny's animated head — the "whocka whocka whocka" machine
     ------------------------------------------------------------ */
  GF.finnyHead = function(cls){
    var stubble = '';
    var dots = [[120,196],[127,208],[136,216],[146,222],[158,226],[170,229],[184,229],[196,226],[208,222],[219,215],[228,206],[235,194],[112,183],[242,183],[118,168],[240,168]];
    for (var i = 0; i < dots.length; i++){
      stubble += '<circle cx="' + dots[i][0] + '" cy="' + dots[i][1] + '" r="2.2" fill="#4d3124" opacity=".55"/>';
    }
    return '' +
    '<svg class="finny-head-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 360 360" role="img" aria-label="Finny\'s animated head saying whocka whocka whocka">' +
      '<g class="fh-bob">' +
        '<path d="M20 360c2-58 52-90 90-101h140c38 11 88 43 90 101z" fill="#9fbd4c" stroke="#11170b" stroke-width="9" stroke-linejoin="round"/>' +
        '<path d="M104 260c38 34 114 34 152 0l18 28c-48 38-140 38-188 0z" fill="#86a33e" stroke="#11170b" stroke-width="8" stroke-linejoin="round"/>' +
        '<path d="M150 307c-2 20-5 36-11 48M212 307c2 18 6 33 14 46" fill="none" stroke="#f0e8cf" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="139" cy="356" r="6" fill="#d8cfae" stroke="#11170b" stroke-width="3"/><circle cx="227" cy="354" r="6" fill="#d8cfae" stroke="#11170b" stroke-width="3"/>' +
        /* back of the cap peeking out behind */
        '<path d="M250 150c42-12 76-4 84 18-16 20-48 20-78 8z" fill="#121416" stroke="#08090a" stroke-width="8" stroke-linejoin="round"/>' +
        /* neck */
        '<path d="M138 222v62c26 20 58 20 84 0v-62z" fill="#d9a07a" stroke="#22150e" stroke-width="8" stroke-linejoin="round"/>' +
        '<path d="M148 246c18 16 46 16 64 0v20c-20 16-44 16-64 0z" fill="#b97f5d" opacity=".7"/>' +
        /* ears */
        '<ellipse cx="93" cy="166" rx="20" ry="27" fill="#e4ad85" stroke="#22150e" stroke-width="8"/>' +
        '<path d="M87 157c10 4 12 14 6 24" fill="none" stroke="#9a6548" stroke-width="5" stroke-linecap="round"/>' +
        '<ellipse cx="267" cy="166" rx="20" ry="27" fill="#e4ad85" stroke="#22150e" stroke-width="8"/>' +
        '<path d="M273 157c-10 4-12 14-6 24" fill="none" stroke="#9a6548" stroke-width="5" stroke-linecap="round"/>' +
        /* side hair */
        '<path d="M101 106c-16 22-10 46 4 54 2-20 6-36 15-48z" fill="#4b2e1e" stroke="#22150e" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M259 106c16 22 10 46-4 54-2-20-6-36-15-48z" fill="#4b2e1e" stroke="#22150e" stroke-width="6" stroke-linejoin="round"/>' +
        /* head */
        '<path d="M104 102c0-28 30-40 76-40s76 12 76 40v64c-2 42-34 66-76 70-42-4-74-28-76-70z" fill="#e8b28b" stroke="#22150e" stroke-width="9" stroke-linejoin="round"/>' +
        /* stubble wash */
        '<path d="M111 158c4 34 18 58 34 68 8 5 22 8 35 8s27-3 35-8c16-10 30-34 34-68-6 18-20 28-38 30-10 8-20 12-31 12s-21-4-31-12c-18-2-32-12-38-30z" fill="#6f4c39" opacity=".42"/>' +
        stubble +
        /* fringe under the cap */
        '<path d="M108 118c4-20 16-34 34-42-5 12-8 22-9 34 12-16 28-28 48-34-4 12-6 22-7 32 14-14 30-24 46-28-4 10-6 20-6 30 12-10 24-18 36-24-3 16-2 24 2 32-12-28-58-42-144 0z" fill="#4b2e1e" stroke="#22150e" stroke-width="6" stroke-linejoin="round"/>' +
        /* cap dome */
        '<path d="M100 92c0-42 30-68 80-68s80 26 80 68c-24-10-50-14-80-14s-56 4-80 14z" fill="#24282c" stroke="#0a0c0e" stroke-width="9" stroke-linejoin="round"/>' +
        '<path d="M180 26c-10 18-14 38-14 62M180 26c10 18 14 38 14 62M130 52c30 10 70 10 100 0" fill="none" stroke="#3a3f45" stroke-width="4" opacity=".8"/>' +
        '<circle cx="180" cy="30" r="7" fill="#3a3f45" stroke="#0a0c0e" stroke-width="3"/>' +
        /* snapback strap across the forehead */
        '<path d="M128 82c26 10 78 10 104 0l-2 15c-26 10-74 10-100 0z" fill="#14171a" stroke="#08090a" stroke-width="5" stroke-linejoin="round"/>' +
        '<rect x="161" y="81" width="38" height="20" rx="4" fill="#8f6b47" stroke="#22150e" stroke-width="4"/>' +
        '<rect x="172" y="85" width="16" height="12" rx="2" fill="#3b2a1b"/>' +
        /* cap star patch */
        '<path d="M222 58l3.2 6.6 7.3 1-5.3 5.1 1.3 7.3-6.5-3.5-6.5 3.5 1.3-7.3-5.3-5.1 7.3-1z" fill="#d6b463" opacity=".85"/>' +
        /* eyebrows */
        '<path class="fh-brow-l" d="M123 126c14-10 29-10 42-2" fill="none" stroke="#3a2417" stroke-width="9" stroke-linecap="round"/>' +
        '<path class="fh-brow-r" d="M195 124c13-8 28-8 42 2" fill="none" stroke="#3a2417" stroke-width="9" stroke-linecap="round"/>' +
        /* eyes */
        '<g class="fh-eyes">' +
          '<ellipse cx="146" cy="147" rx="17" ry="12" fill="#fbf4e8" stroke="#22150e" stroke-width="5.5"/>' +
          '<ellipse cx="214" cy="147" rx="17" ry="12" fill="#fbf4e8" stroke="#22150e" stroke-width="5.5"/>' +
          '<circle cx="149" cy="148" r="8" fill="#5a3a21"/><circle cx="211" cy="148" r="8" fill="#5a3a21"/>' +
          '<circle cx="149" cy="148" r="4.2" fill="#17100b"/><circle cx="211" cy="148" r="4.2" fill="#17100b"/>' +
          '<circle cx="146" cy="145" r="2.4" fill="#fff"/><circle cx="208" cy="145" r="2.4" fill="#fff"/>' +
          '<path d="M130 143c10-8 23-8 33-1M197 142c10-7 23-7 33 1" fill="none" stroke="#22150e" stroke-width="4" stroke-linecap="round"/>' +
        '</g>' +
        /* nose */
        '<path d="M180 143c-8 20-10 34-4 41 5 6 13 5 18-1 3-5 2-11-2-17" fill="none" stroke="#22150e" stroke-width="6.5" stroke-linecap="round"/>' +
        '<path d="M173 186c5 5 12 5 18-1" fill="none" stroke="#9a6247" stroke-width="4" stroke-linecap="round"/>' +
        /* animated mouth and jaw */
        '<g class="fh-mouth">' +
          '<path d="M135 199c28 11 62 11 90 0-5 22-22 35-45 35s-40-13-45-35z" fill="#33161a" stroke="#22150e" stroke-width="6.5" stroke-linejoin="round"/>' +
          '<path d="M147 203c20 8 46 8 66 1l-4 9c-18 6-40 6-58-1z" fill="#fbf4e8"/>' +
          '<path d="M160 224c10-12 30-12 40 0-6 6-12 9-20 9s-14-3-20-9z" fill="#b9525c"/>' +
          '<path d="M135 199c28 11 62 11 90 0" fill="none" stroke="#22150e" stroke-width="6.5" stroke-linecap="round"/>' +
        '</g>' +
        /* smile / cheek creases */
        '<path d="M113 174c5 7 6 14 2 21M247 174c-5 7-6 14-2 21" fill="none" stroke="#9a6247" stroke-width="4.5" stroke-linecap="round"/>' +
      '</g>' +
      /* "whocka" sound bursts beside the head */
      '<g class="fh-burst" fill="none" stroke="#f0c867" stroke-width="7" stroke-linecap="round">' +
        '<path class="fb1" d="M32 188c-8 10-8 24 0 34"/><path class="fb2" d="M18 176c-14 16-14 42 0 58"/>' +
        '<path class="fb3" d="M328 188c8 10 8 24 0 34"/><path class="fb4" d="M342 176c14 16 14 42 0 58"/>' +
      '</g>' +
    '</svg>';
  };

  /* ------------------------------------------------------------
     Location backdrops (inline SVG so nothing extra is fetched)
     ------------------------------------------------------------ */
  var BACKDROPS = {
    bbq: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b425f"/><stop offset=".42" stop-color="#c16b4f"/><stop offset=".68" stop-color="#efb46a"/><stop offset="1" stop-color="#f3d6a0"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="870" cy="310" r="88" fill="#ffe3a8" opacity=".9"/>' +
      '<circle cx="870" cy="310" r="140" fill="#ffd38c" opacity=".18"/>' +
      '<path d="M0 400c160-50 330-30 500 10s380 10 700-40v330H0z" fill="#314a35"/>' +
      '<path d="M0 472c210-36 400-12 600 22s380 6 600-34v240H0z" fill="#22382a"/>' +
      '<path d="M0 575c260-28 520-12 760 14 170 18 310 12 440-10v121H0z" fill="#17261d"/>' +
      /* house */
      '<path d="M760 270l150-90 150 90v210H760z" fill="#3c2f2a" stroke="#1c1512" stroke-width="6"/>' +
      '<path d="M736 278l174-106 174 106" fill="none" stroke="#1c1512" stroke-width="16" stroke-linejoin="round"/>' +
      '<rect x="810" y="318" width="62" height="72" rx="3" fill="#f2c56d" stroke="#1c1512" stroke-width="5"/><path d="M841 318v72M810 354h62" stroke="#1c1512" stroke-width="4"/>' +
      '<rect x="944" y="350" width="58" height="130" fill="#5b3b2b" stroke="#1c1512" stroke-width="5"/><circle cx="989" cy="418" r="4" fill="#e8b33d"/>' +
      /* fence */
      '<g stroke="#1b2a20" stroke-width="6" opacity=".85"><path d="M0 506h1200M0 538h1200" fill="none"/></g>' +
      '<g fill="#1b2a20" opacity=".9"><path d="M46 480h14v86H46zM136 480h14v86h-14zM226 480h14v86h-14zM316 480h14v86h-14zM406 480h14v86h-14zM496 480h14v86h-14zM586 480h14v86h-14zM1048 480h14v86h-14zM1128 480h14v86h-14z"/></g>' +
      /* big tree */
      '<path d="M112 610c8-100 12-190 4-286 26 4 40 2 62-6-10 104-8 194 2 292z" fill="#2a1d15" stroke="#120c08" stroke-width="6"/>' +
      '<g fill="#17271c" stroke="#0d1710" stroke-width="5"><circle cx="116" cy="262" r="96"/><circle cx="198" cy="210" r="102"/><circle cx="84" cy="170" r="84"/><circle cx="218" cy="300" r="78"/><circle cx="38" cy="256" r="64"/></g>' +
      /* string lights */
      '<path d="M196 170C470 262 760 250 960 260" fill="none" stroke="#201812" stroke-width="4"/>' +
      '<g fill="#ffd67c" stroke="#3a2a17" stroke-width="2"><circle cx="260" cy="190" r="8"/><circle cx="336" cy="209" r="8"/><circle cx="416" cy="224" r="8"/><circle cx="500" cy="233" r="8"/><circle cx="586" cy="236" r="8"/><circle cx="670" cy="234" r="8"/><circle cx="752" cy="234" r="8"/><circle cx="834" cy="238" r="8"/></g>' +
      '<ellipse cx="600" cy="670" rx="520" ry="58" fill="#0d1712" opacity=".55"/>';
    },
    fair: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#111b38"/><stop offset=".48" stop-color="#57325d"/><stop offset=".76" stop-color="#e17754"/><stop offset="1" stop-color="#f4b35f"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="910" cy="142" r="70" fill="#fff0c8"/><circle cx="910" cy="142" r="112" fill="#ffe6ad" opacity=".16"/>' +
      '<g fill="#fff" opacity=".65"><circle cx="140" cy="90" r="2"/><circle cx="310" cy="60" r="1.6"/><circle cx="470" cy="110" r="2"/><circle cx="640" cy="52" r="1.5"/><circle cx="760" cy="120" r="1.8"/><circle cx="1080" cy="70" r="2"/><circle cx="1140" cy="150" r="1.4"/></g>' +
      /* far wheel */
      '<g transform="translate(270 330)" fill="none" stroke="#1a1726" opacity=".85"><circle r="160" stroke-width="10"/><circle r="134" stroke-width="4"/><path d="M-160 0h320M0-160v320M-113-113 113 113M113-113-113 113M-150-56 150 56M-56-150 56 150M-150 56 150-56M-56 150 56-150" stroke-width="3"/></g>' +
      '<g fill="#ffd67c" opacity=".9"><circle cx="270" cy="170" r="7"/><circle cx="430" cy="330" r="7"/><circle cx="270" cy="490" r="7"/><circle cx="110" cy="330" r="7"/><circle cx="383" cy="217" r="6"/><circle cx="157" cy="443" r="6"/><circle cx="157" cy="217" r="6"/><circle cx="383" cy="443" r="6"/></g>' +
      '<path d="M238 490l32-238 32 238z" fill="#1a1726"/>' +
      /* tents */
      '<g stroke="#1d1410" stroke-width="6" stroke-linejoin="round">' +
        '<path d="M540 500l110-190 110 190z" fill="#e8d8b7"/><path d="M650 310l-32 190h64z" fill="#b9453d"/><path d="M540 500h220v46H540z" fill="#2b3a34"/>' +
        '<path d="M750 508l92-160 92 160z" fill="#e6c35d"/><path d="M842 348l-24 160h48z" fill="#3c6a58"/><path d="M750 508h184v42H750z" fill="#2b3a34"/>' +
        '<path d="M0 520l100-170 100 170z" fill="#e6c35d"/><path d="M100 350l-26 170h52z" fill="#3c6a58"/><path d="M0 520h200v52H0z" fill="#2b3a34"/>' +
        '<path d="M920 524l84-150 84 150z" fill="#e8d8b7"/><path d="M1004 374l-22 150h44z" fill="#b9453d"/><path d="M920 524h168v42H920z" fill="#2b3a34"/>' +
      '</g>' +
      '<path d="M0 566c240-24 500-28 800-8s300 20 400 8v140H0z" fill="#231826"/>' +
      /* midway lights */
      '<path d="M60 330C350 430 760 430 1140 350" fill="none" stroke="#1b1522" stroke-width="4"/>' +
      '<g fill="#ffd67c" stroke="#3a2a17" stroke-width="2"><circle cx="130" cy="356" r="8"/><circle cx="230" cy="382" r="8"/><circle cx="340" cy="400" r="8"/><circle cx="460" cy="410" r="8"/><circle cx="590" cy="413" r="8"/><circle cx="720" cy="408" r="8"/><circle cx="850" cy="398" r="8"/><circle cx="980" cy="382" r="8"/><circle cx="1090" cy="362" r="8"/></g>' +
      /* crowd */
      '<g fill="#120f1c" opacity=".92"><path d="M70 610c0-30 20-48 46-48s46 18 46 48v60H70zM520 620c0-28 18-44 42-44s42 16 42 44v60H520zM700 600c0-26 16-40 38-40s38 14 38 40v80H700zM1040 612c0-28 18-44 42-44s42 16 42 44v58h-84z"/></g>' +
      '<ellipse cx="600" cy="672" rx="560" ry="52" fill="#0c0813" opacity=".5"/>';
    },
    flea: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#243653"/><stop offset=".5" stop-color="#9c5e56"/><stop offset=".8" stop-color="#e6a268"/><stop offset="1" stop-color="#efc994"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="250" cy="250" r="78" fill="#ffdda2" opacity=".85"/>' +
      '<path d="M0 490c200-34 440-24 660 10s380 16 540-14v214H0z" fill="#4d3828"/>' +
      '<path d="M0 590c240-24 480-8 700 18 200 24 360 12 500-12v104H0z" fill="#2f2219"/>' +
      /* barn / tire shop */
      '<path d="M560 256L930 190l210 74v300H560z" fill="#583d30" stroke="#1b120d" stroke-width="7"/>' +
      '<path d="M540 258 930 170l232 86-18 26-214-76-374 72z" fill="#2b2522" stroke="#1b120d" stroke-width="7" stroke-linejoin="round"/>' +
      '<g stroke="#4d4540" stroke-width="4" opacity=".9"><path d="M590 240l6 38M660 224l6 36M730 208l6 36M800 192l6 38M870 182l6 42M940 192l6 40M1010 212l6 36M1080 232l6 36"/></g>' +
      '<path d="M620 320h220v178H620z" fill="#231a16" stroke="#140d0a" stroke-width="6"/><path d="M620 408h220" stroke="#140d0a" stroke-width="6"/>' +
      '<path d="M745 320v178" stroke="#140d0a" stroke-width="5" opacity=".6"/>' +
      '<rect x="880" y="324" width="118" height="70" rx="4" fill="#e4c268" stroke="#1b120d" stroke-width="5"/><path d="M900 346h78M900 360h56M900 374h66" stroke="#5a421f" stroke-width="5" stroke-linecap="round"/>' +
      '<g fill="#1d1b1b" stroke="#0d0c0c" stroke-width="5"><circle cx="110" cy="560" r="54"/><circle cx="110" cy="560" r="24" fill="#3b342f"/><circle cx="218" cy="580" r="46"/><circle cx="218" cy="580" r="20" fill="#3b342f"/><circle cx="180" cy="500" r="42"/><circle cx="180" cy="500" r="18" fill="#3b342f"/></g>' +
      /* hanging sign + bulbs */
      '<path d="M300 120c220 70 440 70 660 0" fill="none" stroke="#1b1410" stroke-width="4"/>' +
      '<g fill="#ffd67c" stroke="#3a2a17" stroke-width="2"><circle cx="370" cy="143" r="8"/><circle cx="460" cy="157" r="8"/><circle cx="560" cy="163" r="8"/><circle cx="660" cy="163" r="8"/><circle cx="760" cy="155" r="8"/><circle cx="850" cy="141" r="8"/></g>' +
      '<g transform="rotate(-4 500 470)"><rect x="330" y="420" width="276" height="92" rx="8" fill="#e9dcc0" stroke="#1b120d" stroke-width="6"/><path d="M356 454h160M356 476h116" stroke="#5a421f" stroke-width="7" stroke-linecap="round"/></g>' +
      '<path d="M458 420v-38" stroke="#1b1410" stroke-width="5"/><path d="M458 384l56 18-56 18z" fill="#b9453d" stroke="#1b120d" stroke-width="4"/>' +
      '<ellipse cx="600" cy="674" rx="560" ry="46" fill="#17100b" opacity=".55"/>';
    },
    quarry: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#375a75"/><stop offset=".48" stop-color="#a8bfc0"/><stop offset=".75" stop-color="#e8c68e"/><stop offset="1" stop-color="#d9a56c"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="980" cy="150" r="74" fill="#fff3cc" opacity=".9"/><circle cx="980" cy="150" r="120" fill="#ffe8aa" opacity=".2"/>' +
      /* mesas */
      '<path d="M0 430l80-150h210l60 72h120l54-112h250l76 122h120l80-80h150v218H0z" fill="#a76446" stroke="#3d261b" stroke-width="7" stroke-linejoin="round"/>' +
      '<path d="M0 470l120-70 130 34 140-62 150 56 150-74 140 54 160-52 210 82v80H0z" fill="#c58257" stroke="#3d261b" stroke-width="6" stroke-linejoin="round"/>' +
      '<g stroke="#7a4630" stroke-width="5" opacity=".6" fill="none"><path d="M60 392h300M470 332h280M840 356h260M160 500h280M620 528h320"/><path d="M120 380l30 34M560 318l40 38M960 348l40 34"/></g>' +
      '<path d="M0 548c240-34 470-24 700 10s330 6 500-26v168H0z" fill="#8d5c3d"/>' +
      '<path d="M0 606c240-26 470-12 700 16s360 4 500-22v100H0z" fill="#5c3c2a"/>' +
      /* rope posts */
      '<g><path d="M90 540v-112M280 520v-112M1090 540v-112M930 524v-106" stroke="#3a281c" stroke-width="12" stroke-linecap="round"/><path d="M90 452c60 44 130 42 190 12M930 444c54 42 108 40 160 0" fill="none" stroke="#e8d4ad" stroke-width="5" stroke-dasharray="4 8"/></g>' +
      '<g fill="#e9d6b2" stroke="#3d261b" stroke-width="4"><path d="M450 560h320l44 76H406z"/><path d="M450 560h320v14H450z" fill="#b98a5b"/></g>' +
      '<ellipse cx="600" cy="676" rx="560" ry="48" fill="#2a1a12" opacity=".5"/>';
    },
    road: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081021"/><stop offset=".55" stop-color="#1a2a4a"/><stop offset=".82" stop-color="#70404e"/><stop offset="1" stop-color="#c17752"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="880" cy="150" r="84" fill="#ffefc7"/><circle cx="880" cy="150" r="136" fill="#ffe7ad" opacity=".14"/>' +
      '<g fill="#fff" opacity=".65"><circle cx="130" cy="80" r="2"/><circle cx="290" cy="142" r="1.5"/><circle cx="410" cy="56" r="2"/><circle cx="610" cy="112" r="1.6"/><circle cx="1040" cy="70" r="2"/><circle cx="1120" cy="180" r="1.4"/><circle cx="740" cy="40" r="1.4"/></g>' +
      '<path d="M0 430c260-30 560-28 800 0s300 20 400 10v260H0z" fill="#15231d"/>' +
      /* road perspective */
      '<path d="M560 418 300 700h660L620 418z" fill="#2a2e38" stroke="#12151b" stroke-width="5"/>' +
      '<path d="M590 430 480 700M640 420l120 280" fill="none" stroke="#e8d9b8" stroke-width="5" opacity=".7"/>' +
      '<g fill="#f0c75e" opacity=".85"><path d="M592 440h6l3 26h-10zM590 492h10l5 40h-18zM587 566h18l8 62h-32z"/></g>' +
      /* telephone poles */
      '<g stroke="#0e1512" stroke-width="7" stroke-linecap="round" fill="none"><path d="M200 520V310M160 322h80M168 344h64M1020 510V298M980 310h80M988 332h64"/><path d="M160 322c120 34 260 30 430 8M980 310c-120 34-250 30-410 12"/></g>' +
      /* far cop glow */
      '<g opacity=".9"><circle cx="610" cy="420" r="34" fill="#5e9fe0" opacity=".3"/><circle cx="628" cy="420" r="28" fill="#e04f52" opacity=".3"/><circle cx="610" cy="418" r="5" fill="#83c2ff"/><circle cx="630" cy="418" r="5" fill="#ff6363"/></g>' +
      '<ellipse cx="600" cy="684" rx="560" ry="42" fill="#05080d" opacity=".62"/>';
    },
    supper: function(){
      return '<defs><linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1325"/><stop offset=".55" stop-color="#1b2b47"/><stop offset=".82" stop-color="#4a3850"/><stop offset="1" stop-color="#87554b"/></linearGradient></defs>' +
      '<rect width="1200" height="700" fill="url(#bd-sky)"/>' +
      '<circle cx="930" cy="140" r="82" fill="#ffefc7"/><circle cx="930" cy="140" r="136" fill="#ffe7ad" opacity=".14"/>' +
      '<g fill="#fff" opacity=".7"><circle cx="130" cy="76" r="2"/><circle cx="280" cy="134" r="1.5"/><circle cx="430" cy="52" r="2"/><circle cx="590" cy="110" r="1.5"/><circle cx="1050" cy="84" r="2"/><circle cx="1130" cy="160" r="1.4"/><circle cx="760" cy="46" r="1.5"/></g>' +
      '<path d="M0 452c200-40 420-34 620 2s380 20 580-18v264H0z" fill="#1b2a25"/>' +
      '<circle cx="143" cy="455" r="180" fill="#e8a33d" opacity=".07"/>' +
      /* house */
      '<path d="M790 318l150-88 150 88v200H790z" fill="#332a2d" stroke="#120e15" stroke-width="6"/>' +
      '<path d="M766 326l174-104 174 104" fill="none" stroke="#120e15" stroke-width="16" stroke-linejoin="round"/>' +
      '<rect x="846" y="366" width="62" height="70" rx="3" fill="#f2c56d" stroke="#120e15" stroke-width="5"/><path d="M877 366v70M846 401h62" stroke="#120e15" stroke-width="4"/>' +
      '<rect x="962" y="386" width="58" height="132" fill="#4b3334" stroke="#120e15" stroke-width="5"/><circle cx="1007" cy="454" r="4" fill="#e8b33d"/>' +
      /* tree silhouette */
      '<path d="M78 634c10-112 10-208 0-306 28 6 44 2 68-8-10 118-8 212 2 314z" fill="#0f1716" stroke="#070b0a" stroke-width="6"/>' +
      '<g fill="#13211c" stroke="#070b0a" stroke-width="5"><circle cx="80" cy="262" r="102"/><circle cx="178" cy="216" r="108"/><circle cx="36" cy="172" r="80"/><circle cx="206" cy="314" r="82"/></g>' +
      /* string lights across yard */
      '<path d="M208 188C470 300 760 290 962 300" fill="none" stroke="#0f0b0c" stroke-width="4"/>' +
      '<g fill="#ffd67c" stroke="#3a2a17" stroke-width="2"><circle cx="266" cy="216" r="9"/><circle cx="348" cy="241" r="9"/><circle cx="434" cy="260" r="9"/><circle cx="524" cy="272" r="9"/><circle cx="616" cy="277" r="9"/><circle cx="706" cy="276" r="9"/><circle cx="794" cy="273" r="9"/><circle cx="878" cy="278" r="9"/></g>' +
      '<g opacity=".18" fill="#ffd67c"><circle cx="524" cy="272" r="34"/><circle cx="706" cy="276" r="34"/><circle cx="878" cy="278" r="34"/></g>' +
      /* table with pies and plates */
      '<g><path d="M210 574h620l44 34H166z" fill="#6e4a33" stroke="#1b120d" stroke-width="6"/><path d="M166 608h708v20H166z" fill="#4a3021" stroke="#1b120d" stroke-width="6"/><path d="M236 628v58M842 628v58" stroke="#1b120d" stroke-width="16" stroke-linecap="round"/></g>' +
      '<g stroke="#1b120d" stroke-width="5"><circle cx="420" cy="560" r="46" fill="#d99a55"/><circle cx="420" cy="560" r="34" fill="#c67f40"/><path d="M388 552c22 14 42 14 64 0M402 532l18 20 18-20" fill="none" stroke="#7a4826" stroke-width="5"/><ellipse cx="612" cy="566" rx="52" ry="20" fill="#e7d2aa"/><circle cx="746" cy="560" r="34" fill="#e1b85f"/><circle cx="746" cy="560" r="22" fill="#f3db9a"/></g>' +
      '<g fill="#e8dcc2" stroke="#1b120d" stroke-width="3"><rect x="300" y="542" width="28" height="38" rx="4"/><rect x="516" y="546" width="28" height="34" rx="4"/><rect x="818" y="544" width="28" height="36" rx="4"/></g>' +
      '<ellipse cx="600" cy="686" rx="570" ry="40" fill="#070b0b" opacity=".6"/>';
    }
  };

  GF.backdrop = function(kind){
    var fn = BACKDROPS[kind] || BACKDROPS.bbq;
    return '<div class="backdrop" data-kind="' + kind + '" aria-hidden="true"><svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" focusable="false">' + fn() + '</svg></div>';
  };

})();
