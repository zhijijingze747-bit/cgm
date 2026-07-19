import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import GUI from 'lil-gui';
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { createNoise2D } from "simplex-noise";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private geometry!: THREE.BufferGeometry;
    private material!: THREE.Material;
    private cube!: THREE.Mesh;
    private light!: THREE.Light;
    

    constructor() {

    }

    // 画面部分の作成(表示する枠ごとに)*
    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer();
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0x495ed));
        renderer.shadowMap.enabled = true; //シャドウマップを有効にする

        //カメラの設定
        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.copy(cameraPos);
        camera.lookAt(new THREE.Vector3(0, 0, 0));

        const orbitControls = new OrbitControls(camera, renderer.domElement);

        this.createScene();
        // 毎フレームのupdateを呼んで，render
        // reqestAnimationFrame により次フレームを呼ぶ
        const render: FrameRequestCallback = (_time) => {
            orbitControls.update();

            renderer.render(this.scene, camera);
            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);

        renderer.domElement.style.cssFloat = "left";
        renderer.domElement.style.margin = "10px";
        return renderer.domElement;
    }

    // シーンの作成(全体で1回)
    private createScene = () => {
        this.scene = new THREE.Scene();
        const noise2D = createNoise2D();

        this.geometry = new THREE.BoxGeometry(1, 1, 1);
        this.material = new THREE.MeshLambertMaterial({ color: 0x55ff00 });
        this.cube = new THREE.Mesh(this.geometry, this.material);
        this.cube.castShadow = true;
        // this.scene.add(this.cube);
        
        const gui = new GUI(); // GUI用のインスタンスの生成
        const guiObj = { rotationSpeedX: 0.01, rotationSpeedY: 0.01, visible: true,color: '#ffffff', size:`Medium`}; 
        gui.add(guiObj,`size`, [`Wave`,`Klein`,`Perlin`]);


        //波の図形
        const wavePlane= (u:number, v:number, target:THREE.Vector3) =>{
            const r = 30;
            const x = u * r - r/2;
            const z = v * r - r/2;
            const l = Math.sqrt(x*x + z*z);
            const y = Math.sin(l)*3;
            target.set(x, y, z);
        }
        
        const waveGeometry = new ParametricGeometry(wavePlane, 30, 30);

        const paramMaterial = new THREE.MeshPhongMaterial({color:0x00ffff, side:THREE.DoubleSide,flatShading:true});
        const lineMaterial  = new THREE.LineBasicMaterial({color: 0xffffff,transparent:true, opacity:0.5})
        

        const waveGroup = new THREE.Group();
        waveGroup.add(new THREE.Mesh(waveGeometry,paramMaterial));
        waveGroup.add(new THREE.LineSegments(waveGeometry,lineMaterial));
        this.scene.add(waveGroup);


        //クレインのツボ
        const keleinPlane= (u:number, v:number, target:THREE.Vector3) =>{
            u = u * Math.PI * 2;
            v = v * Math.PI * 2;
            const r = 4 - 2 * Math.cos(u);
            let x = 0;
            let y = 0;
            if(0 <= u && u < Math.PI){
                x = 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(u) *Math.cos(v);
                y = 16 * Math.sin(u)+ r * Math.sin(u) * Math.cos(v);
            }else{
                x = 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(v+Math.PI);
                y = 16 * Math.sin(u)
            }
            const z = r * Math.sin(v);
            target.set(x, y, z);
        }
        
        const kleinGeometry = new ParametricGeometry(keleinPlane, 30, 30);        
        const kleinGroup = new THREE.Group();
        kleinGroup.add(new THREE.Mesh(kleinGeometry,paramMaterial));
        kleinGroup.add(new THREE.LineSegments(kleinGeometry,lineMaterial));
        kleinGroup.visible = false;
        this.scene.add(kleinGroup);

        //perlin noise
        const perlinPlane= (u:number, v:number, target:THREE.Vector3) =>{
            const r = 30;
            const x = u * r - r / 2;
            const z = v * r - r / 2;

            const freqency = 0.05;
            const amplitude = 3.0;
            const y = noise2D(x * freqency, z* freqency) * amplitude;
            target.set(x, y, z);
        }
        
        const perlinGeometry = new ParametricGeometry(perlinPlane, 30, 30);        
        const perlinGroup = new THREE.Group();
        perlinGroup.add(new THREE.Mesh(perlinGeometry,paramMaterial));
        perlinGroup.add(new THREE.LineSegments(perlinGeometry,lineMaterial));
        perlinGroup.visible = false;
        this.scene.add(perlinGroup);

        
        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);


    
        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {
            
            if(guiObj.size == "Wave"){
                waveGroup.visible = true;
                kleinGroup.visible = false;
                perlinGroup.visible = false;
            }else if (guiObj.size == "Klein"){
                waveGroup.visible = false;
                kleinGroup.visible = true;
                perlinGroup.visible = false;
            }else if (guiObj.size =="Perlin"){
                waveGroup.visible = false;
                kleinGroup.visible = false;
                perlinGroup.visible = true;
            }

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(-15, 15, 15));
    document.body.appendChild(viewport);
}
