import {REGIONS,TERRAIN,PLAYER_HOUSE} from './data.js';
export async function createMap(canvas,onSelect,getGame){
 let THREE;try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');}catch(e){canvas.parentElement.classList.add('map-offline');return {select(){},reset(){},rebuild(){},destroy(){}};}
 let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;}catch{canvas.parentElement.classList.add('map-offline');return {select(){},reset(){},rebuild(){},destroy(){}};}
 const scene=new THREE.Scene();scene.background=new THREE.Color('#151913');scene.fog=new THREE.FogExp2('#151913',.027);
 const camera=new THREE.PerspectiveCamera(38,canvas.clientWidth/canvas.clientHeight,.1,100);camera.position.set(8,12,15);const target=new THREE.Vector3(0,0,0);
 scene.add(new THREE.HemisphereLight('#d4c19c','#26312d',2));const sun=new THREE.DirectionalLight('#ffe4b1',3);sun.position.set(-4,10,7);sun.castShadow=true;scene.add(sun);const fill=new THREE.PointLight('#758a84',50,26);fill.position.set(5,5,-5);scene.add(fill);
 const mat=(color,roughness=.88)=>new THREE.MeshStandardMaterial({color,roughness,flatShading:true});
 const groundMat=mat('#272b22');const base=new THREE.Mesh(new THREE.CylinderGeometry(7.1,7.4,.65,8),mat('#29281f'));base.position.y=-.55;base.receiveShadow=true;scene.add(base);
 // Faceted terrain tiles form an original, stylized realm.
 const land=new THREE.Group();scene.add(land);let seed=72;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let x=-6.4;x<=6.4;x+=.72)for(let z=-4.5;z<=4.5;z+=.72){const jitterX=(rand()-.5)*.16,jitterZ=(rand()-.5)*.16;const height=.08+rand()*.38;const geo=new THREE.ConeGeometry(.55+rand()*.12,height,6,1);const color=new THREE.Color().setHSL(.22+rand()*.04,.12+rand()*.1,.15+rand()*.1);const tile=new THREE.Mesh(geo,mat(color));tile.position.set(x+jitterX,-.2+height/2,z+jitterZ);tile.rotation.y=rand()*Math.PI;tile.receiveShadow=true;tile.castShadow=true;land.add(tile);}
 // River winding through the Vale.
 const pts=[new THREE.Vector3(-6,.02,-1.5),new THREE.Vector3(-4,.03,-.9),new THREE.Vector3(-2,.02,-1.3),new THREE.Vector3(0,.02,-.55),new THREE.Vector3(2,.03,-.8),new THREE.Vector3(4,.02,-.1),new THREE.Vector3(6,.02,.4)];const river=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.11,6,false),mat('#344a4d',.3));scene.add(river);
 // Border paths, ancient roads and scattered woods.
 for(const z of [-1.65,1.55]){const road=new THREE.Mesh(new THREE.BoxGeometry(12,.025,.045),mat('#84765b'));road.position.set(0,.04,z);scene.add(road);}
 for(let i=0;i<45;i++){const x=(rand()-.5)*12,z=(rand()-.5)*8;if(Math.min(...REGIONS.map(r=>Math.hypot(r.x-x,r.z-z)))<.68)continue;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.035,.07,.3,4),mat('#514233'));trunk.position.set(x,.04,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(.22,.52,5),mat('#334539'));crown.position.set(x,.39,z);crown.castShadow=true;scene.add(crown);}
 const markers=new Map(),pickables=[];
 function ownerColor(owner){if(owner===PLAYER_HOUSE)return '#d2b66f';return getGame().houses.find(h=>h.id===owner)?.color||'#7a7465';}
 function buildMarkers(){for(const obj of pickables)scene.remove(obj);pickables.length=0;markers.clear();for(const r of getGame().regions){const color=ownerColor(r.owner),g=new THREE.Group();g.position.set(r.x,.2,r.z);g.userData.region=r.id;
 const halo=new THREE.Mesh(new THREE.CylinderGeometry(.52,.68,.12,6),mat('#25291f'));halo.position.y=.02;g.add(halo);
 const mound=new THREE.Mesh(new THREE.ConeGeometry(.55,.28,6),mat(TERRAIN[r.terrain]?.color||'#6c6048'));mound.position.y=.17;g.add(mound);
 const castleMat=mat(color);const keep=new THREE.Mesh(new THREE.BoxGeometry(.23,.33,.23),castleMat);keep.position.y=.47;keep.castShadow=true;g.add(keep);for(const [dx,dz] of [[-.22,-.13],[.22,-.13],[-.22,.13],[.22,.13]]){const tower=new THREE.Mesh(new THREE.BoxGeometry(.1,.24,.1),castleMat);tower.position.set(dx,.42,dz);g.add(tower);}
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.68,5),mat('#b8a67b'));pole.position.set(.24,.8,0);g.add(pole);const banner=new THREE.Mesh(new THREE.PlaneGeometry(.22,.24),new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.7}));banner.position.set(.29,.95,0);g.add(banner);
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,.9,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.y=.34;hit.userData.region=r.id;g.add(hit);pickables.push(hit);scene.add(g);markers.set(r.id,g);}}
 buildMarkers();
 let selected=null;function select(id){selected=id;markers.forEach((m,k)=>{m.scale.setScalar(k===id?1.2:1);});onSelect(id);}
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null,dragging=false,rotY=0,rotX=0,distance=18,auto=true;
 function pos(e){const rect=canvas.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;}
 canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};dragging=true;auto=false;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;rotY-=dx*.006;rotX=THREE.MathUtils.clamp(rotX+dy*.004,-.42,.5);down={x:e.clientX,y:e.clientY};});canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){pos(e);raycaster.setFromCamera(pointer,camera);const found=raycaster.intersectObjects(pickables);if(found.length)select(found[0].object.userData.region);}dragging=false;down=null;});canvas.addEventListener('wheel',e=>{distance=THREE.MathUtils.clamp(distance+e.deltaY*.008,10,27);auto=false;},{passive:true});
 function reset(){rotY=0;rotX=0;distance=18;auto=true;}let frame;
 function animate(){frame=requestAnimationFrame(animate);if(auto)rotY+=.00025;const y=distance*.7+rotX*5;camera.position.set(Math.sin(rotY)*distance,y,Math.cos(rotY)*distance);camera.lookAt(target);renderer.render(scene,camera);}animate();
 const resize=new ResizeObserver(()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}});resize.observe(canvas);
 return {select,reset,rebuild:buildMarkers,destroy(){cancelAnimationFrame(frame);resize.disconnect();renderer.dispose();}};
}
