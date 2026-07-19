//24FI009 井澤知紀
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as TWEEN from "@tweenjs/tween.js";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private cloud!: THREE.Points;
    private tweenGroup = new TWEEN.Group();

    // プログラムでテクスチャを作成する関数
    private generateSprite = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const context = canvas.getContext('2d')!;
        const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.2, 'rgba(0,255,255,1)');
        gradient.addColorStop(0.4, 'rgba(0,0,64,1)');
        gradient.addColorStop(1, 'rgba(0,0,0,1)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 16, 16);
        const texture = new THREE.Texture(canvas);
        texture.needsUpdate = true;
        return texture;
    }

    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(width, height);
        renderer.setClearColor(0x000000);

        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.copy(cameraPos);
        const orbitControls = new OrbitControls(camera, renderer.domElement);

        this.createScene();

        const render: FrameRequestCallback = (time) => {
            orbitControls.update();
            this.tweenGroup.update(time);
            renderer.render(this.scene, camera);
            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);

        return renderer.domElement;
    }

    private createScene = () => {
        this.scene = new THREE.Scene();
        const particleNum = 1000;
        const geometry = new THREE.BufferGeometry();
        
        const positions = new Float32Array(particleNum * 3);
        const targetPositions = new Float32Array(particleNum * 3);

        for (let i = 0; i < particleNum; i++) {
            // 初期位置（原点）
            positions[i * 3] = 0;
            positions[i * 3 + 1] = 0;
            positions[i * 3 + 2] = 0;

            // 球状の目的地を計算
            const phi = Math.acos(Math.random() * 2 - 1);
            const theta = Math.random() * Math.PI * 2;
            targetPositions[i * 3] = 5 * Math.sin(phi) * Math.cos(theta);
            targetPositions[i * 3 + 1] = 5 * Math.sin(phi) * Math.sin(theta);
            targetPositions[i * 3 + 2] = 5 * Math.cos(phi);
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({ 
            size: 0.5, 
            map: this.generateSprite(), // プログラム生成したテクスチャを使用
            blending: THREE.AdditiveBlending, 
            depthWrite: false, 
            transparent: true,
            opacity: 0.8
        });

        this.cloud = new THREE.Points(geometry, material);
        this.scene.add(this.cloud);

        // Tweenによるアニメーション
        const tweenInfo = { progress: 0 };
        const updateParticles = () => {
            const posAttr = this.cloud.geometry.getAttribute('position') as THREE.BufferAttribute;
            for (let i = 0; i < particleNum; i++) {
                posAttr.setXYZ(i,
                    tweenInfo.progress * targetPositions[i * 3],
                    tweenInfo.progress * targetPositions[i * 3 + 1],
                    tweenInfo.progress * targetPositions[i * 3 + 2]
                );
            }
            posAttr.needsUpdate = true;
        };

        const expand = new TWEEN.Tween(tweenInfo).to({ progress: 1 }, 2000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateParticles);
        const contract = new TWEEN.Tween(tweenInfo).to({ progress: 0 }, 2000).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateParticles);

        expand.chain(contract);
        contract.chain(expand);
        expand.start();
        this.tweenGroup.add(expand, contract);
    }
}
window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(0, 0, 10));
    document.body.appendChild(viewport);
}