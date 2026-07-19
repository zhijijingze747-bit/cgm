import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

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

        this.geometry = new THREE.BoxGeometry(1, 1, 1);
        this.material = new THREE.MeshLambertMaterial({ color: 0x55ff00 });
        this.cube = new THREE.Mesh(this.geometry, this.material);
        /*this.scene.add(this.cube);
        
        const addCube =() => {
    //Cubeのサイズを決める
        const cubeSize: number = Math.random()* 1.0 + 0.25;
    //GeometryとMaterialを作成する
        const cubeGeometry: THREE.BufferGeometry = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);
        const cubeMaterial: THREE.Material = new THREE.MeshLambertMaterial({ color: Math.random() * 0xffffff });
    //Cubeオブジェクトを生成する
        const cubeAdd: THREE.Mesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
    //Cubeオブジェクトのプロパティを設定する
        cubeAdd.name = "cube-" + this.scene.children.length;
    //Cubeオブジェクトを移動する
        cubeAdd.position.x = Math.round((Math.random() * 5)) - 2.5;
        cubeAdd.position.y = Math.round((Math.random() * 5)) - 2.5;
        cubeAdd.position.z = Math.round((Math.random() * 5)) - 2.5;
    //Cubeオブジェクトを回転させる
         cubeAdd.rotation.x = THREE.MathUtils.degToRad(Math.random() * 45);
         cubeAdd.rotation.y = THREE.MathUtils.degToRad(Math.random() * 45);
    //シーンに追加する
         this.scene.add(cubeAdd);

 }

 for (let i: number = 0; i < 30; i++) {
   addCube();
}*/

/*const addObject = () =>{
    //Geometryの生成
  const addObjectGeometry: THREE.BufferGeometry = new THREE.TorusGeometry(5,1);
    //Materialの生成
　const meshMaterial: THREE.Material = new THREE.MeshNormalMaterial({side:THREE.DoubleSide});

    //オブジェクトの生成
　const addObject: THREE.Mesh = new THREE.Mesh(addObjectGeometry, meshMaterial);

    //オブジェクトのシーンへの追加
this.scene.add(addObject);

}
addObject();
*/

const addRandomObject = () => {
        let geometry: THREE.BufferGeometry;
            
        // 0〜2の乱数を発生させる
        const randval = Math.floor(Math.random() * 3);
            
            const size = Math.random() * 1.0 + 0.5;

            switch(randval) {
                case 0:
                    // 立方体
                    geometry = new THREE.BoxGeometry(size, size, size);
                    break;
                case 1:
                    // 球体
                    geometry = new THREE.SphereGeometry(size / 2, 32, 32);
                    break;
                case 2:
                default:
                    // 円錐
                    geometry = new THREE.ConeGeometry(size / 2, size, 32);
                    break;
            }
            const material = new THREE.MeshPhongMaterial({ 
                color: Math.random() * 0xffffff 
            });

            const RandObj = new THREE.Mesh(geometry, material);

            RandObj.position.x = (Math.random() - 0.5) * 15;
            RandObj.position.y = size / 2; 
            RandObj.position.z = (Math.random() - 0.5) * 15;

            RandObj.rotation.x = Math.random() * Math.PI;
            RandObj.rotation.y = Math.random() * Math.PI;

            this.scene.add(RandObj);
        }

        for (let i = 0; i < 40; i++) {
            addRandomObject();
        }
        
        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);

        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {
            this.cube.rotateX(0.01);

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(-3, 3, 3));
    document.body.appendChild(viewport);
}
