//24FI009井澤知紀
//8-1
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";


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

        
        // 頂点座標の定義
        const vertices = new Float32Array([
            0.5,  0.5, 0.5,
            -0.5, 0.5, 0.5, 
            -0.5,  -0.5, 0.5,
            0.5,  -0.5,  0.5,

            0.5,  0.5,  -0.5,
            -0.5, 0.5, -0.5, 
            -0.5,  -0.5, -0.5,
            0.5,  -0.5,  -0.5,
        ]);
        // 頂点インデックス
        const indices = [ 
            0, 1, 2,
            2, 3, 0,

            4, 0, 3,
            3, 7, 4,

            5, 4, 7,
            7, 6, 5,
            
            1, 5, 6,
            6, 2, 1,

            4, 5, 1,
            1, 0, 4,

            3, 2, 6,
            6, 7, 3,
        ];

        const colors = new Float32Array([
            0.0, 0.0, 0.0, 
            1.0, 0.0, 0.0, 
            1.0, 1.0, 0.0, 
            0.0, 1.0, 0.0,
            0.0, 0.0, 1.0,
            1.0, 0.0, 1.0,
            1.0, 1.0, 1.0,
            0.0, 1.0, 1.0,
        ]);

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute( 'position', new THREE.BufferAttribute( vertices, 3 ) );
        geometry.setAttribute( 'color', new THREE.BufferAttribute( colors, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();  

        

        const material = new THREE.MeshBasicMaterial( { vertexColors:true } );
        const mesh = new THREE.Mesh( geometry, material );
        this.scene.add(mesh);

        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);
    
        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

async function readFile(path:string): Promise<string> {
    return new Promise((resolve => {
        const loader = new THREE.FileLoader();
        loader.load(path, (data) => {
                if(typeof data === "string") {
                    resolve(data);
                } else {
                    const decoder = new TextDecoder('utf-8');
                    const decodedString = decoder.decode(data);
                    resolve(decodedString);
                }
            },
        );
    }));
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(3, 3, 3));
    document.body.appendChild(viewport);
}
