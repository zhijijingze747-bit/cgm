//24FI009井澤知紀
//8 ouyou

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
    private createScene = async() => {
        this.scene = new THREE.Scene();

        
        const addSceneFromObjFile = async (filePath: string) => {  
        const meshStr = await readFile(filePath);
        
        const mtlFileName = meshStr.match(/^mtllib\s+(.+)$/m)?.[1];
        let texturePath = "";
        if (mtlFileName) {
            const mtlStr = await readFile("./src/" + mtlFileName); // パスは適宜調整
            texturePath = mtlStr.match(/^map_Kd\s+(.+)$/m)?.[1] || "";
        }

        const allPositions: number[][] = [];
        const allUvs: number[][] = [];
        const finalVertices: number[] = [];
        const finalUvs: number[] = [];
        const finalIndices: number[] = [];

        const meshLines = meshStr.split("\n");
        for (const line of meshLines) {
            const parts = line.trim().split(/\s+/);
            const type = parts[0];

            if (type === "v") {
                allPositions.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
            } else if (type === "vt") {
                allUvs.push([parseFloat(parts[1]), parseFloat(parts[2])]);
            } else if (type === "f") {
                for (let i = 1; i <= 3; i++) {
                    const [vIdx, vtIdx] = parts[i].split("/").map(x => parseInt(x) - 1);
                    
                    finalVertices.push(...allPositions[vIdx]);
                    finalUvs.push(...allUvs[vtIdx]);
                    finalIndices.push(finalIndices.length);
                }
            }
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(finalVertices), 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(finalUvs), 2));
        geometry.setIndex(finalIndices);
        geometry.computeVertexNormals();

        const texture = texturePath ? new THREE.TextureLoader().load("./src/" + texturePath) : null;
        const material = new THREE.MeshBasicMaterial({ map: texture });

        const mesh = new THREE.Mesh(geometry, material);
        this.scene.add(mesh);
    };

        await addSceneFromObjFile("./src/dice.obj");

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

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(0, 0, 3));
    document.body.appendChild(viewport);
}
