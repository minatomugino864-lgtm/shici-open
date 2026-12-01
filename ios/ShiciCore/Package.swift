// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ShiciCore",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "ShiciCore", targets: ["ShiciCore"]),
        .executable(name: "ShiciSelfCheck", targets: ["ShiciSelfCheck"])
    ],
    targets: [
        .target(name: "ShiciCore"),
        .testTarget(name: "ShiciCoreTests", dependencies: ["ShiciCore"]),
        .executableTarget(
            name: "ShiciSelfCheck",
            dependencies: ["ShiciCore"]
        )
    ]
)
