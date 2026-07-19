import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private light!: THREE.Light;
    private cloud!:THREE.Points;
    private clouds: THREE.Points[] = [];

    constructor() {

    }

    // 画面部分の作a成(表示する枠ごとに)*
    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer();
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0x000000));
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
        

        const generateSprite = (r: number, g: number, b: number) =>{
            //新しいキャンバスの作成
            const canvas = document.createElement('canvas');
            canvas.width = 16;
            canvas.height = 16;

            //円形のグラデーションの作成
            const context = canvas.getContext('2d')!;
            const gradient = context.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, canvas.width / 2);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.2, `rgba(${r}, ${g}, ${b},1)`);
            gradient.addColorStop(0.4, `rgba(${Math.floor(r/4)}, ${Math.floor(g/4)}, ${Math.floor(b/4)},1)`);
            gradient.addColorStop(1, 'rgba(0,0,0,1)');
            
            context.fillStyle = gradient;
            context.fillRect(0, 0, canvas.width, canvas.height);
            //テクスチャの生成
            const texture = new THREE.Texture(canvas);
            texture.needsUpdate = true;
            return texture;
        }

        const createPoints = (geom: THREE.BufferGeometry,r: number, g: number, b: number)=> {
            geom.deleteAttribute('uv');
            const material = new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.5,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                map: generateSprite( r, g, b)
            });
            return new THREE.Points(geom, material);
        }
        
        const cloud1 = createPoints(new THREE.TorusGeometry(3, 0.8, 16, 12), 255, 0, 0);
        const cloud2 = createPoints(new THREE.TorusGeometry(3, 0.8, 16, 12), 0, 255, 0);
        const cloud3 = createPoints(new THREE.TorusGeometry(3, 0.8, 16, 12), 0, 0, 255);
        this. clouds.push(cloud1, cloud2, cloud3);
        this.scene.add(cloud1, cloud2, cloud3);

        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);
    

        const timer = new THREE.Timer();
        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {
            timer.update(); //タイマーの更新
            const deltaTime = timer.getDelta();
            this.clouds[0].rotation.z += 0.5 * deltaTime;
            this.clouds[1].rotation.z += 0.75 * deltaTime;
            this.clouds[2].rotation.z += 1.0 * deltaTime;
            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}



window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(0, 0, 10));
    document.body.appendChild(viewport);
}
