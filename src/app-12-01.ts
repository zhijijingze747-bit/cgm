import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from 'cannon-es';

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
        //物理演算を行う空間を作成
        const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0)});
        
        world.defaultContactMaterial.friction = 0.01;
        world.defaultContactMaterial.restitution= 0.0;
        
        const dWidth = 0.075;
        const dHeight = 0.75;
        const dDepth = 0.3;

        const dominoes: {
            mesh: THREE.Mesh;
            body: CANNON.Body;
        }[] = [];
        

        let dNumber = 60;
        const radius = 3;

        const geometry = new THREE.BoxGeometry(dWidth, dHeight, dDepth);
        const material = new THREE.MeshLambertMaterial({ color: 0x00ff00 });
        

        const cubeShape = new CANNON.Box(new CANNON.Vec3(dWidth/2, dHeight/2, dDepth/2));
        

        

        //平面
        const phongMaterial = new THREE.MeshPhongMaterial();
        const planeGeometry = new THREE.PlaneGeometry(25, 25);
        const planeMesh = new THREE.Mesh(planeGeometry, phongMaterial);
        planeMesh.material.side = THREE.DoubleSide; // 両面
        planeMesh.rotateX(-Math.PI / 2);

        this.scene.add(planeMesh);

        const planeShape = new CANNON.Plane()
        const planeBody = new CANNON.Body({ mass: 0 })
        planeBody.addShape(planeShape)
        planeBody.position.set(planeMesh.position.x, planeMesh.position.y, planeMesh.position.z);
        planeBody.quaternion.set(planeMesh.quaternion.x, planeMesh.quaternion.y, planeMesh.quaternion.z, planeMesh.quaternion.w);

        world.addBody(planeBody)

        for(let i = 0; i<dNumber; i++){
            const cube = new THREE.Mesh(geometry, material);
            const angle = Math.PI * 2 / dNumber * i;
            cube.position.x = radius * Math.sin(angle);
            cube.position.y = dHeight / 2;
            cube.position.z = radius * Math.cos(angle);
            cube.rotation.y = angle ;
            this.scene.add(cube);

            const cubeBody = new CANNON.Body({ mass: 5 });
            cubeBody.addShape(cubeShape);

            cubeBody.position.set(cube.position.x, cube.position.y, cube.position.z);
            cubeBody.quaternion.set(cube.quaternion.x, cube.quaternion.y, cube.quaternion.z, cube.quaternion.w);

            world.addBody(cubeBody);
            dominoes.push({
                mesh: cube,
                body: cubeBody
            });
        }

        dominoes[0].body.quaternion.setFromEuler(
            0,
            0,
            -Math.PI / 12 
        );

        // グリッド表示
        const gridHelper = new THREE.GridHelper( 10,);
        this.scene.add( gridHelper );  

        // 軸表示
        const axesHelper = new THREE.AxesHelper( 5 );
        this.scene.add( axesHelper );
        
        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);
    
        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {
            world.fixedStep();

            for(const domino of dominoes){

                domino.mesh.position.set(
                    domino.body.position.x,
                    domino.body.position.y,
                    domino.body.position.z
                );

                domino.mesh.quaternion.set(
                    domino.body.quaternion.x,
                    domino.body.quaternion.y,
                    domino.body.quaternion.z,
                    domino.body.quaternion.w
                );
            }

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(5, 5, 5));
    document.body.appendChild(viewport);
}
