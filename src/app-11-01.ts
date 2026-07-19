//24FI009 井澤知紀
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as TWEEN from "@tweenjs/tween.js";


class ThreeJSContainer {
    private scene!: THREE.Scene;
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

        const geometry = new THREE.BoxGeometry();
        const material = new THREE.MeshPhongMaterial({ color: 0xFF0000 });
        const cube = new THREE.Mesh(geometry, material);
        this.scene.add(cube);

        // Tweenでコントロールする変数の定義
        const tweeninfo = {x: 0, y:2.0};

        //  Tweenでパラメータの更新の際に呼び出される関数
        const updatePos =()=>{
            cube.position.x = tweeninfo.x;
            cube.position.y = tweeninfo.y;
        }
        // Tweenの作成
        const tween1 = new TWEEN.Tween(tweeninfo).to({ x: 2, y: 0 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updatePos);
        const tween2 = new TWEEN.Tween(tweeninfo).to({ x: 0, y: -2 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updatePos);
        const tween3 = new TWEEN.Tween(tweeninfo).to({ x: -2, y: 0 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updatePos);
        const tween4 = new TWEEN.Tween(tweeninfo).to({ x: 0, y: 2 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updatePos);

        tween1.chain(tween2);
        tween2.chain(tween3);
        tween3.chain(tween4);
        tween4.chain(tween1);
        // グループの生成
        const group = new TWEEN.Group();
        group.add(tween1);
        group.add(tween2);
        group.add(tween3);
        group.add(tween4);

        // アニメーションの開始
        tween1.start();

        const greenCubeGeometry = new THREE.BoxGeometry();
        const greenMaterial = new THREE.MeshPhongMaterial({ color: 0x00FF00 });
        const greenCube = new THREE.Mesh(greenCubeGeometry, greenMaterial);
        this.scene.add(greenCube);
        
        let greenCubeTweeninfo = {x:0, y:-2};
        let updateGreenCubePos=()=>{
            greenCube.position.x = greenCubeTweeninfo.x;
            greenCube.position.y = greenCubeTweeninfo.y;
        }

        const greentween1 = new TWEEN.Tween(greenCubeTweeninfo).to({ x: -2, y: 0 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateGreenCubePos);
        const greentween2 = new TWEEN.Tween(greenCubeTweeninfo).to({ x: 0, y: 2 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateGreenCubePos);
        const greentween3 = new TWEEN.Tween(greenCubeTweeninfo).to({ x: 2, y: 0 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateGreenCubePos);
        const greentween4 = new TWEEN.Tween(greenCubeTweeninfo).to({ x: 0, y: -2 }, 1000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateGreenCubePos);

        greentween1.chain(greentween2);
        greentween2.chain(greentween3);
        greentween3.chain(greentween4);
        greentween4.chain(greentween1);
        

        group.add(greentween1);
        group.add(greentween2);
        group.add(greentween3);
        group.add(greentween4);

        greentween1.start();
                
        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);
    
        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {

            
            requestAnimationFrame(update);
            group.update(_time);//追加分
            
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
