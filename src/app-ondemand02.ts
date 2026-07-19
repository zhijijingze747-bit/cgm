//24FI009 井澤知紀

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private light!: THREE.Light;
    private crystalGroup!: THREE.Group;

    constructor() {

    }

    // 画面部分の作成(表示する枠ごとに)
    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer();
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0x0b1622));
        renderer.shadowMap.enabled = true; //シャドウマップを有効にする

        //カメラの設定
        const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
        camera.position.copy(cameraPos);
        camera.lookAt(new THREE.Vector3(0, 0.4, 0));

        const orbitControls = new OrbitControls(camera, renderer.domElement);
        orbitControls.target.set(0, 0.4, 0);

        this.createScene();
        // 毎フレームのupdateを呼んで，render
        // reqestAnimationFrame により次フレームを呼ぶ
        const render: FrameRequestCallback = (_time) => {
            orbitControls.update();

            // 水晶をゆっくり回転させて、光っている感じを演出
            if (this.crystalGroup) {
                this.crystalGroup.rotation.y += 0.01;
            }

            renderer.render(this.scene, camera);
            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);

        renderer.domElement.style.cssFloat = "left";
        renderer.domElement.style.margin = "10px";
        return renderer.domElement;
    }

    // ===== 魔法瓶(LatheGeometry) =====
    private createPotionBottle = (): THREE.Group => {
        const profile: THREE.Vector2[] = [
            new THREE.Vector2(0.00, 0.00),
            new THREE.Vector2(0.28, 0.00),  // 底面
            new THREE.Vector2(0.32, 0.06),
            new THREE.Vector2(0.36, 0.28),  // 胴の膨らみ
            new THREE.Vector2(0.30, 0.46),
            new THREE.Vector2(0.13, 0.56),  // くびれ(ネック開始)
            new THREE.Vector2(0.11, 0.78),  // ネック(まっすぐ)
            new THREE.Vector2(0.18, 0.84),  // 口の縁(リム)
        ];

        const bottleGeometry = new THREE.LatheGeometry(profile, 32);
        const bottleMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x33ffaa,
            transparent: true,
            opacity: 0.55,
            roughness: 0.15,
            metalness: 0.0,
            transmission: 0.4,
            side: THREE.DoubleSide,
        });
        const bottleMesh = new THREE.Mesh(bottleGeometry, bottleMaterial);
        bottleMesh.castShadow = true;

        // 瓶の中で光る「魔法の液体」を、瓶より一回り小さいLatheで表現
        const liquidProfile: THREE.Vector2[] = [
            new THREE.Vector2(0.00, 0.02),
            new THREE.Vector2(0.24, 0.02),
            new THREE.Vector2(0.28, 0.20),
            new THREE.Vector2(0.24, 0.40),
            new THREE.Vector2(0.10, 0.50),
        ];
        const liquidGeometry = new THREE.LatheGeometry(liquidProfile, 32);
        const liquidMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ff88,
            emissive: 0x00ff88,
            emissiveIntensity: 0.8,
            side: THREE.DoubleSide,
        });
        const liquidMesh = new THREE.Mesh(liquidGeometry, liquidMaterial);

        const group = new THREE.Group();
        group.add(bottleMesh);
        group.add(liquidMesh);
        return group;
    }

    // ===== きのこ(LatheGeometry) =====
    private createMushroom = (capColor: number, scale: number): THREE.Group => {
        const profile: THREE.Vector2[] = [
            new THREE.Vector2(0.00, 0.00),
            new THREE.Vector2(0.09, 0.00),   // 軸の根元
            new THREE.Vector2(0.09, 0.32),   // 軸(まっすぐ)
            new THREE.Vector2(0.30, 0.32),   // 傘の裏側(急に広がる)
            new THREE.Vector2(0.42, 0.40),   // 傘の一番広い部分
            new THREE.Vector2(0.30, 0.55),
            new THREE.Vector2(0.00, 0.60),   // 傘の頂点
        ];
        const geometry = new THREE.LatheGeometry(profile, 24);
        const stemMaterial = new THREE.MeshPhongMaterial({ color: 0xfff4d6 });
        const capMaterial = new THREE.MeshPhongMaterial({ color: capColor, shininess: 30 });

        // 軸部分と傘部分で色を分けるため、頂点グループでマテリアルを分ける代わりに
        // シンプルに2つのLatheGeometryに分割して作成する
        const stemProfile: THREE.Vector2[] = [
            new THREE.Vector2(0.00, 0.00),
            new THREE.Vector2(0.09, 0.00),
            new THREE.Vector2(0.09, 0.32),
            new THREE.Vector2(0.00, 0.32),
        ];
        const capProfile: THREE.Vector2[] = [
            new THREE.Vector2(0.00, 0.30),
            new THREE.Vector2(0.30, 0.30),
            new THREE.Vector2(0.42, 0.38),
            new THREE.Vector2(0.30, 0.53),
            new THREE.Vector2(0.00, 0.58),
        ];
        const stemGeometry = new THREE.LatheGeometry(stemProfile, 16);
        const capGeometry = new THREE.LatheGeometry(capProfile, 24);

        const stemMesh = new THREE.Mesh(stemGeometry, stemMaterial);
        const capMesh = new THREE.Mesh(capGeometry, capMaterial);
        stemMesh.castShadow = true;
        capMesh.castShadow = true;

        const group = new THREE.Group();
        group.add(stemMesh);
        group.add(capMesh);
        group.scale.setScalar(scale);
        return group;
    }

    // ===== 魔法の水晶(ExtrudeGeometry) =====
    private createCrystal = (): THREE.Group => {
        const starShape = new THREE.Shape();
        const spikes = 5;
        const outerRadius = 0.35;
        const innerRadius = 0.15;
        for (let i = 0; i < spikes * 2; ++i) {
            const radius = (i % 2 === 0) ? outerRadius : innerRadius;
            const angle = (Math.PI / spikes) * i - Math.PI / 2;
            const px = radius * Math.cos(angle);
            const py = radius * Math.sin(angle);
            if (i === 0) {
                starShape.moveTo(px, py);
            } else {
                starShape.lineTo(px, py);
            }
        }
        starShape.closePath();

        const extrudeSettings = {
            steps: 1,
            depth: 0.18,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.04,
            bevelSegments: 2,
        };
        const geometry = new THREE.ExtrudeGeometry(starShape, extrudeSettings);
        geometry.center();

        const material = new THREE.MeshStandardMaterial({
            color: 0xaa66ff,
            emissive: 0x6622cc,
            emissiveIntensity: 0.6,
            metalness: 0.3,
            roughness: 0.2,
        });
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });

        const mesh = new THREE.Mesh(geometry, material);
        const line = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), lineMaterial);
        mesh.castShadow = true;

        const group = new THREE.Group();
        group.add(mesh);
        group.add(line);
        group.rotation.x = Math.PI / 2.2; // 少し傾けて浮遊している感じに
        return group;
    }

    // ===== 地面(苔むした地面) =====
    private createGround = (): THREE.Mesh => {
        const groundGeometry = new THREE.CircleGeometry(3, 48);
        const groundMaterial = new THREE.MeshPhongMaterial({ color: 0x1e3d24, side: THREE.DoubleSide });
        const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.receiveShadow = true;
        return groundMesh;
    }

    // シーンの作成(全体で1回)
    private createScene = () => {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x0b1622, 4, 12);

        // 地面
        this.scene.add(this.createGround());

        // 魔法瓶(中央やや左)
        const bottle = this.createPotionBottle();
        bottle.position.set(-0.9, 0, 0.2);
        this.scene.add(bottle);

        // きのこを複数配置(大きさ・色を少しずつ変える)
        const mushroomColors = [0xd94f4f, 0xd9944f, 0xb04fd9];
        const mushroomPositions: [number, number, number][] = [
            [0.6, 0, -0.3],
            [1.1, 0, 0.5],
            [0.3, 0, 0.9],
        ];
        mushroomPositions.forEach((pos, i) => {
            const mushroom = this.createMushroom(mushroomColors[i % mushroomColors.length], 0.8 + i * 0.15);
            mushroom.position.set(pos[0], pos[1], pos[2]);
            this.scene.add(mushroom);
        });

        // 魔法瓶の上に浮かぶ水晶
        this.crystalGroup = this.createCrystal();
        this.crystalGroup.position.set(-0.9, 1.15, 0.2);
        this.scene.add(this.crystalGroup);

        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff, 0.7);
        const lvec = new THREE.Vector3(1, 1.5, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        (this.light as THREE.DirectionalLight).castShadow = true;
        this.scene.add(this.light);

        // 魔法瓶と水晶の光を演出するポイントライト
        const magicLight = new THREE.PointLight(0x66ffcc, 1.2, 4);
        magicLight.position.set(-0.9, 0.8, 0.2);
        this.scene.add(magicLight);

        // 補助光(全体を柔らかく照らす、夜の森なので控えめ)
        const ambient = new THREE.AmbientLight(0x8899ff, 0.4);
        this.scene.add(ambient);

        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame により次フレームを呼ぶ
        const update: FrameRequestCallback = (_time) => {

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    // 起動時に魔法瓶・きのこ・水晶がすべて見えるカメラ位置
    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(2.2, 2.0, 3.2));
    document.body.appendChild(viewport);
}